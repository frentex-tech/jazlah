import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { FEATURE_FLAGS } from '@modules/settings';
import { AUDIT_FIELD_LABELS } from './audit-field-labels.constants';

/**
 * Every field an audit entry records in `before` or `after` has its Arabic and English
 * label, so the audit log page never shows a raw key. Walks every source file that writes
 * audit entries, resolves the keys of each `before:` / `after:` (object literals, spreads,
 * the snapshot functions they call, typed values) with the type checker, and fails on a
 * key without a label, or on a snapshot it cannot read that is not listed below.
 */

const ROOT = join(__dirname, '..', '..', '..');
const SRC = join(ROOT, 'src');

/** Snapshots whose keys are built at run time, and where their keys are checked instead. */
const BUILT_AT_RUN_TIME: Readonly<Record<string, string>> = {
  'src/modules/settings/feature-flags.service.ts':
    'the changed flags: every FEATURE_FLAGS name is checked below',
  'src/modules/settings/settings-audit-snapshot.ts':
    'dotted settings paths: flattened from the type of what each changedSettingsFields call reads',
  'src/modules/complaints/admin-complaints.service.ts':
    '`change.before` / `change.after`: the `decide` literals in the same file are walked',
};

/** Reads audit entries, writes none. */
const NOT_WRITERS = new Set(['src/modules/staff/audit-log.service.ts']);

type Found = { keys: Set<string>; unread: string[] };

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === 'generated' ? [] : sourceFiles(path);
    return entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.spec.ts') &&
      !entry.name.includes('.fake.')
      ? [path]
      : [];
  });
}

const writers = sourceFiles(join(SRC, 'modules')).filter(
  (path) =>
    !NOT_WRITERS.has(relative(ROOT, path)) &&
    /AuditLogWriter|AuditSnapshot/.test(readFileSync(path, 'utf8')),
);

const config = ts.getParsedCommandLineOfConfigFile(
  join(ROOT, 'tsconfig.json'),
  {},
  { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined },
);
if (config === undefined) throw new Error('tsconfig.json could not be read');
const program = ts.createProgram(writers, config.options);
const checker = program.getTypeChecker();

function where(node: ts.Node): string {
  const file = node.getSourceFile();
  const { line } = file.getLineAndCharacterOfPosition(node.getStart());
  return `${relative(ROOT, file.fileName)}:${line + 1}`;
}

function declarationOf(callee: ts.Expression): ts.Node | undefined {
  let symbol = checker.getSymbolAtLocation(callee);
  if (symbol !== undefined && symbol.flags & ts.SymbolFlags.Alias) {
    symbol = checker.getAliasedSymbol(symbol);
  }
  return symbol?.valueDeclaration;
}

function returnedExpressions(fn: ts.SignatureDeclaration): ts.Expression[] {
  if (ts.isArrowFunction(fn) && !ts.isBlock(fn.body)) return [fn.body];
  const found: ts.Expression[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isFunctionLike(node) && node !== fn) return;
    if (ts.isReturnStatement(node) && node.expression !== undefined) {
      found.push(node.expression);
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(fn, visit);
  return found;
}

function keysOfType(type: ts.Type, node: ts.Node, into: Found): void {
  for (const part of type.isUnion() ? type.types : [type]) {
    if (part.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined)) continue;
    if (part.getStringIndexType() !== undefined) {
      into.unread.push(where(node));
      continue;
    }
    for (const property of part.getProperties()) into.keys.add(property.name);
  }
}

function keysOf(expression: ts.Expression, into: Found): void {
  if (
    expression.kind === ts.SyntaxKind.NullKeyword ||
    (ts.isIdentifier(expression) && expression.text === 'undefined')
  ) {
    return;
  }
  if (ts.isParenthesizedExpression(expression)) {
    keysOf(expression.expression, into);
  } else if (ts.isConditionalExpression(expression)) {
    keysOf(expression.whenTrue, into);
    keysOf(expression.whenFalse, into);
  } else if (ts.isObjectLiteralExpression(expression)) {
    for (const property of expression.properties) {
      if (ts.isSpreadAssignment(property)) {
        keysOf(property.expression, into);
      } else if (property.name !== undefined) {
        into.keys.add(property.name.getText());
      }
    }
  } else if (ts.isCallExpression(expression)) {
    const declaration = declarationOf(expression.expression);
    if (
      declaration !== undefined &&
      ts.isFunctionLike(declaration) &&
      'body' in declaration &&
      declaration.body !== undefined
    ) {
      for (const returned of returnedExpressions(declaration)) {
        keysOf(returned, into);
      }
    } else {
      keysOfType(checker.getTypeAtLocation(expression), expression, into);
    }
  } else {
    keysOfType(checker.getTypeAtLocation(expression), expression, into);
  }
}

/** The dotted paths `changedSettingsFields` can record: nested objects flattened, lists and dates kept whole. */
function settingsPaths(
  type: ts.Type,
  prefix: string,
  into: Found,
  only?: ReadonlySet<string>,
): void {
  for (const property of type.getProperties()) {
    if (only !== undefined && !only.has(property.name)) continue;
    const path = prefix === '' ? property.name : `${prefix}.${property.name}`;
    const inner = checker.getNonNullableType(checker.getTypeOfSymbol(property));
    const isLeaf =
      !(inner.flags & ts.TypeFlags.Object) ||
      checker.isArrayType(inner) ||
      checker.isTupleType(inner) ||
      inner.getSymbol()?.name === 'Date';
    if (isLeaf) into.keys.add(path);
    else settingsPaths(inner, path, into);
  }
}

/** The names `keys` can hold, when it is built from `Object.entries(changes)` or `Object.keys(changes)`: the properties of the changes' type. */
function changeableKeys(keys: ts.Expression): ReadonlySet<string> | undefined {
  const declaration = ts.isIdentifier(keys)
    ? checker.getSymbolAtLocation(keys)?.valueDeclaration
    : undefined;
  if (
    declaration === undefined ||
    !ts.isVariableDeclaration(declaration) ||
    declaration.initializer === undefined
  ) {
    return undefined;
  }
  let source: ts.Expression | undefined;
  const visit = (node: ts.Node): void => {
    if (
      source === undefined &&
      ts.isCallExpression(node) &&
      /^Object\.(entries|keys)$/.test(node.expression.getText()) &&
      node.arguments.length === 1
    ) {
      source = node.arguments[0];
    }
    ts.forEachChild(node, visit);
  };
  visit(declaration.initializer);
  return source === undefined
    ? undefined
    : new Set(
        checker
          .getTypeAtLocation(source)
          .getProperties()
          .map((property) => property.name),
      );
}

function snapshotKeys(): { keys: Map<string, string>; unread: string[] } {
  const keys = new Map<string, string>();
  const unread: string[] = [];
  for (const path of writers) {
    const file = program.getSourceFile(path);
    if (file === undefined) throw new Error(`${path} is not in the program`);
    const visit = (node: ts.Node): void => {
      if (
        ts.isPropertyAssignment(node) &&
        ts.isIdentifier(node.name) &&
        (node.name.text === 'before' || node.name.text === 'after')
      ) {
        const found: Found = { keys: new Set(), unread: [] };
        keysOf(node.initializer, found);
        for (const key of found.keys) keys.set(key, where(node));
        unread.push(
          ...found.unread.filter(
            (at) => !(at.split(':')[0] in BUILT_AT_RUN_TIME),
          ),
        );
      }
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'changedSettingsFields' &&
        node.arguments.length > 1
      ) {
        const found: Found = { keys: new Set(), unread: [] };
        settingsPaths(
          checker.getTypeAtLocation(node.arguments[1]),
          '',
          found,
          changeableKeys(node.arguments[0]),
        );
        for (const key of found.keys) keys.set(key, where(node));
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  return { keys, unread };
}

describe('AUDIT_FIELD_LABELS', () => {
  const { keys, unread } = snapshotKeys();

  it('finds the audit writers it walks', () => {
    expect(writers.length).toBeGreaterThan(10);
    expect(keys.size).toBeGreaterThan(20);
  });

  it('labels every field an audit entry records, in Arabic and English', () => {
    const missing = [...keys]
      .filter(
        ([key]) =>
          AUDIT_FIELD_LABELS[key]?.ar === undefined ||
          AUDIT_FIELD_LABELS[key]?.en === undefined,
      )
      .map(([key, at]) => `${key} (${at})`);
    expect(missing).toEqual([]);
  });

  it('reads every snapshot, or knows where its keys are checked', () => {
    expect(unread).toEqual([]);
  });

  it('labels every feature flag (the flags change is built at run time)', () => {
    expect(
      FEATURE_FLAGS.filter((flag) => !(flag in AUDIT_FIELD_LABELS)),
    ).toEqual([]);
  });
});

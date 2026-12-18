import { phoneSearchParts } from './phone-search-parts';

describe('phoneSearchParts', () => {
  it('adds the international form of a local number', () => {
    expect(phoneSearchParts('0500')).toEqual(['0500', '966500']);
  });

  it('reads Arabic digits and drops separators', () => {
    expect(phoneSearchParts('٠٥٠ ١٢')).toEqual(['05012', '9665012']);
  });

  it('keeps digits not starting with 0 as they are', () => {
    expect(phoneSearchParts('+966 55')).toEqual(['96655']);
  });

  it('answers nothing for a name, and a lone 0 only as itself', () => {
    expect(phoneSearchParts('محمد')).toEqual([]);
    expect(phoneSearchParts('0')).toEqual(['0']);
  });
});

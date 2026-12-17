import { TextField, Switch } from "@/shared/ui";
// @ts-expect-error label required
const unlabeled = <Switch />;
// @ts-expect-error hiding the label requires a reason
const hidden = <TextField label="test" labelHidden />;

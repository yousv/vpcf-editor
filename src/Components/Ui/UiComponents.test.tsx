import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';
import { Button } from './Button';
import { Divider } from './Divider';
import { IconButton } from './IconButton';
import { SaveIcon } from './Icons';
import { Input } from './Input';
import { Swatch } from './Swatch';
import { UnsavedBar } from './UnsavedBar';
import { RenderWithStore, ResetAppStoreState } from '../../Test/RenderHelpers';

describe('Ui primitives', () => {
  ResetAppStoreState();

  it('renders buttons in every variant and state', () => {
    const { container } = RenderWithStore(
      <>
        <Button Children="Default" />
        <Button Children="Primary" Variant="primary" />
        <Button Children="Ghost" Variant="ghost" />
        <Button Children="Danger" Variant="danger" />
        <Button Children="Disabled" IsDisabled />
        <IconButton Title="Save" OnClick={() => {}} Children={<SaveIcon />} />
      </>,
      {}
    );
    expect(container).toMatchSnapshot();
  });

  it('renders inputs, badges, dividers and swatches', () => {
    const { container } = RenderWithStore(
      <>
        <Input Value="" OnChange={() => {}} Placeholder="Filter files" />
        <Input Value="#FF0000" OnChange={() => {}} HasMonospaceFont />
        <Badge Children="3 files" />
        <Divider />
        <Swatch HexColor="#ff0000" />
        <Swatch HexColor="#00ff00" OnClick={() => {}} IsSelected />
      </>,
      {}
    );
    expect(container).toMatchSnapshot();
  });

  it('renders the unsaved bar only with pending changes', () => {
    const { container } = RenderWithStore(
      <>
        <UnsavedBar Count={0} Noun="change" />
        <UnsavedBar Count={2} Noun="change" OnDiscard={() => {}} />
      </>,
      {}
    );
    expect(container).toMatchSnapshot();
  });
});

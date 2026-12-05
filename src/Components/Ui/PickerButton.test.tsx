import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PickerButton } from './PickerButton';

describe('PickerButton', () => {
  it('reports live changes but commits only when Apply is clicked', () => {
    const OnInput = vi.fn();
    const OnCommit = vi.fn();
    render(<PickerButton CurrentHex="#FF0000" OnInput={OnInput} OnCommit={OnCommit} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pick color' }));
    fireEvent.change(screen.getByLabelText('Hex color'), { target: { value: '#00FF00' } });

    expect(OnInput).toHaveBeenLastCalledWith('#00FF00');
    expect(OnCommit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Apply color' }));

    expect(OnCommit).toHaveBeenCalledTimes(1);
    expect(OnCommit).toHaveBeenCalledWith('#00FF00');
  });

  it('does not commit while the native picker changes', () => {
    const OnCommit = vi.fn();
    render(<PickerButton CurrentHex="#FF0000" OnCommit={OnCommit} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pick color' }));
    fireEvent.change(screen.getByLabelText('Native color picker'), { target: { value: '#0000ff' } });

    expect(OnCommit).not.toHaveBeenCalled();
  });

  it('rejects an invalid hex draft instead of committing a fallback', () => {
    const OnCommit = vi.fn();
    render(<PickerButton CurrentHex="#FF0000" OnCommit={OnCommit} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pick color' }));
    fireEvent.change(screen.getByLabelText('Hex color'), { target: { value: '#12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply color' }));

    expect(OnCommit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a valid hex color')).toBeTruthy();
  });
});

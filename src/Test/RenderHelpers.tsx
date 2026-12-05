import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { useAppStore } from '../Store/AppStore';
import type { AppConfig, ColorField, FileEditorState } from '../Types';

const InitialStoreState = useAppStore.getState();

export function ResetAppStoreState(): void {
  useAppStore.setState(InitialStoreState, true);
}

export function RenderWithStore(Element: ReactElement, StoreState: Partial<ReturnType<typeof useAppStore.getState>>): RenderResult {
  useAppStore.setState(StoreState);
  return render(Element);
}

export function MakeColorField(FieldName: string, Value: string, FieldIndex = 0): ColorField {
  return {
    fieldType: 'm_Color',
    value: Value,
    fullMatch: `${FieldName} = [${Value}]`,
    prefix: `${FieldName} = `,
    fieldName: FieldName,
    rawName: FieldName,
    filename: 'particle.vpcf',
    gradientBlockIndex: -1,
    stopIndex: -1,
    stopPosition: '',
    start: 0,
    end: 0,
    fieldIndex: FieldIndex,
  };
}

export function MakeEditorState(Fields: ColorField[]): FileEditorState {
  const OriginalColors: Record<number, number[]> = {};
  Fields.forEach((Field, Index) => {
    OriginalColors[Index] = Field.value.split(',').map((Part) => Number(Part.trim()));
  });
  return { fields: Fields, pendingChanges: {}, originalColors: OriginalColors };
}

export const DefaultConfig: AppConfig = {
  folderPath: 'C:/Particles',
  palettes: [],
  colorMatchThreshold: 30,
  colorDisplayMode: 'hex',
};

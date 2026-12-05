const RawTextExternalChangeEventName = 'vpcf-raw-text-external-change';

export interface RawTextExternalChangeDetail {
  Filename: string;
  Content: string;
}

export function DispatchRawTextExternalChange(Filename: string, Content: string): void {
  window.dispatchEvent(new CustomEvent<RawTextExternalChangeDetail>(
    RawTextExternalChangeEventName,
    { detail: { Filename, Content } }
  ));
}

export function SubscribeRawTextExternalChange(
  Handler: (Detail: RawTextExternalChangeDetail) => void
): () => void {
  const Listener = (Event: Event) => Handler((Event as CustomEvent<RawTextExternalChangeDetail>).detail);
  window.addEventListener(RawTextExternalChangeEventName, Listener);
  return () => window.removeEventListener(RawTextExternalChangeEventName, Listener);
}

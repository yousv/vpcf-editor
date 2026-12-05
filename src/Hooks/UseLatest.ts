import { useRef } from 'react';

export function UseLatest<Value>(Value: Value) {
  const Latest = useRef(Value);
  Latest.current = Value;
  return Latest;
}

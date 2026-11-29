export const match = {
  object: (value: Record<string, unknown>): unknown =>
    expect.objectContaining(value) as unknown,
  any: (constructor: unknown): unknown => expect.any(constructor) as unknown,
  notContaining: (value: string): unknown =>
    expect.not.stringContaining(value) as unknown,
  notMatching: (value: string): unknown =>
    expect.not.stringMatching(value) as unknown,
};

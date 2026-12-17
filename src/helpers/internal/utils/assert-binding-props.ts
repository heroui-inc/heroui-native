type BindingProps = {
  bind?: unknown;
  value?: unknown;
  defaultValue?: unknown;
};

export function assertBindingProps(
  component: string,
  { bind, value, defaultValue }: BindingProps,
  binding = bind
): void {
  if (binding && (value !== undefined || defaultValue !== undefined)) {
    throw new Error(
      `${component} cannot combine bind with value or defaultValue`
    );
  }
}

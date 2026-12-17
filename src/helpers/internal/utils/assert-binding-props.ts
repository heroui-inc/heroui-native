type BindingProps = {
  bind?: unknown;
  value?: unknown;
  defaultValue?: unknown;
};

export function assertBindingProps(
  component: string,
  { bind, value, defaultValue }: BindingProps
): void {
  if (bind && (value !== undefined || defaultValue !== undefined)) {
    throw new Error(
      `${component} cannot combine bind with value or defaultValue`
    );
  }
}

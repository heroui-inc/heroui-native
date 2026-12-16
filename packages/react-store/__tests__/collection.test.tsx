import { collection } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { observer } from '../src';

it('only rerenders the observed ID and detaches on unmount', async () => {
  const list = collection<{ id: string; price: number }>({ key: 'id' });
  list.add({ id: 'a', price: 1 });
  list.add({ id: 'b', price: 2 });
  const renders = { a: 0, b: 0 };
  const Row = observer(function Row({ id }: { id: 'a' | 'b' }) {
    renders[id]++;
    return <Text>{list.get(id)?.price ?? 'missing'}</Text>;
  });
  const { unmount } = await render(
    <>
      <Row id="a" />
      <Row id="b" />
    </>
  );
  const watched = list.at('a');
  expect(countSubscribers(watched)).toBe(1);
  await act(() => {
    list.move('a', 'b');
  });
  expect(renders).toEqual({ a: 1, b: 1 });
  await act(() => {
    list.update('a', { price: 42 });
  });
  expect(screen.getByText('42')).toBeTruthy();
  expect(renders).toEqual({ a: 2, b: 1 });
  await act(() => {
    list.remove('a');
    list.add({ id: 'c', price: 3 });
  });
  expect(screen.getByText('missing')).toBeTruthy();
  await act(() => {
    list.add({ id: 'a', price: 7 });
  });
  expect(screen.getByText('7')).toBeTruthy();
  expect(renders).toEqual({ a: 4, b: 1 });
  await unmount();
  expect(countSubscribers(watched)).toBe(0);
});

it('renders an in-place edit for a row and its changed field only', async () => {
  const list = collection<{ id: number; price: number; name: string }>({
    key: 'id',
  });
  list.add({ id: 1, price: 10, name: 'item' });
  const renders = { row: 0, price: 0, name: 0 };
  const Row = observer(function Row() {
    renders.row++;
    return <Text>Row {list.get(1)?.price}</Text>;
  });
  const Price = observer(function Price() {
    renders.price++;
    return <Text>Price {list.field(1, 'price').get()}</Text>;
  });
  const Name = observer(function Name() {
    renders.name++;
    return <Text>{list.field(1, 'name').get()}</Text>;
  });
  const { unmount } = await render(
    <>
      <Row />
      <Price />
      <Name />
    </>
  );
  const price = list.field(1, 'price');
  await act(() => {
    price.set(20);
  });
  expect(screen.getByText('Row 20')).toBeTruthy();
  expect(screen.getByText('Price 20')).toBeTruthy();
  expect(renders).toEqual({ row: 2, price: 2, name: 1 });
  await act(() => {
    list.set(1, 'name', 'new');
  });
  expect(screen.getByText('new')).toBeTruthy();
  expect(renders).toEqual({ row: 3, price: 2, name: 2 });
  await unmount();
  expect(countSubscribers(price)).toBe(0);
});

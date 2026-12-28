import { Slider, Text, type SliderProps, type SliderValue } from './setup/components';
import { allOfType, box, drag, render, screen } from './setup/render';

const Example = ({ thumbs = 1, ...props }: SliderProps & { thumbs?: number }) => (
  <Slider {...props}>
    <Slider.Output />
    <Slider.Track>
      <Slider.Fill />
      {Array.from({ length: thumbs }, (_, index) => (
        <Slider.Thumb key={index} index={index}>
          <Text>{`thumb ${index}`}</Text>
        </Slider.Thumb>
      ))}
    </Slider.Track>
  </Slider>
);
const thumb = (index = 0) => screen.getByText(`thumb ${index}`);

/** How far a thumb travels from the minimum to the maximum: the 120 pt track without the thumb. */
const travel = () => 120 - (box('thumb 0').props.layout.width as number);

test('formats its value', async () => {
  await render(<Example value={0.3} maxValue={1} step={0.1} formatOptions={{ style: 'percent' }} />);

  expect(screen.getByText('30%')).toBeInTheViewTree();
});

test('clamps values to its range', async () => {
  await render(<Example value={[-20, 140]} thumbs={2} />);

  expect(screen.getByText('0 – 100')).toBeInTheViewTree();
});

test('places its thumb and fill at the value', async () => {
  await render(<Example value={25} />);

  expect(box('thumb 0')).toHaveLayout({ left: travel() / 4 });
});

test('reports each step of a drag, then its end', async () => {
  const onChange = vi.fn();
  const onChangeEnd = vi.fn();
  await render(<Example defaultValue={0} step={10} onChange={onChange} onChangeEnd={onChangeEnd} />);

  // The second move stays on the same step, so it isn't a change.
  await drag(thumb(), { x: travel() * 0.31 }, { x: travel() * 0.33 }, { x: travel() * 0.5 });

  expect(onChange.mock.calls).toEqual([[30], [50]]);
  expect(onChangeEnd.mock.calls).toEqual([[50]]);
  expect(screen.getByText('50')).toBeInTheViewTree();
});

test('stops at its maximum', async () => {
  const onChange = vi.fn();
  await render(<Example defaultValue={90} onChange={onChange} />);

  await drag(thumb(), { x: 500 });

  expect(onChange.mock.calls).toEqual([[100]]);
});

test('drags up to increase when vertical', async () => {
  const onChange = vi.fn();
  await render(<Example defaultValue={0} orientation="vertical" onChange={onChange} />);

  await drag(thumb(), { y: -500 });

  expect(onChange.mock.calls).toEqual([[100]]);
});

test('a range thumb stops at its neighbour', async () => {
  const onChange = vi.fn<(value: SliderValue) => void>();
  await render(<Example defaultValue={[20, 60]} thumbs={2} onChange={onChange} />);

  await drag(thumb(0), { x: 500 });
  await drag(thumb(1), { x: -500 });

  expect(onChange.mock.calls).toEqual([[[60, 60]]]);
});

test('follows a controlled value', async () => {
  const onChange = vi.fn();
  await render(<Example value={40} onChange={onChange} />);

  await drag(thumb(), { x: 500 });
  expect(onChange).toHaveBeenCalledWith(100);
  expect(screen.getByText('40')).toBeInTheViewTree();

  await screen.rerender(<Example value={70} onChange={onChange} />);
  expect(screen.getByText('70')).toBeInTheViewTree();
});

test('takes no drags while disabled', async () => {
  await render(<Example isDisabled defaultValue={10} />);

  await expect(drag(thumb(), { x: 50 })).rejects.toThrow();
});

test('fills between the thumbs of a range', async () => {
  await render(
    <Slider value={[25, 75]}>
      <Slider.Track>
        <Slider.Fill style={{ background: 'red' }} />
        <Slider.Thumb index={0}>
          <Text>thumb 0</Text>
        </Slider.Thumb>
        <Slider.Thumb index={1} />
      </Slider.Track>
    </Slider>
  );
  const fill = allOfType('View').find((view) => view.props.style?.background === 'red')!;

  expect(fill).toHaveLayout({ left: travel() / 4, width: travel() / 2 + (120 - travel()) });
});

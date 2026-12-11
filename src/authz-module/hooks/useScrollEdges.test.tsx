import { useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { useScrollEdges } from './useScrollEdges';

const Scroller = () => {
  const ref = useRef<HTMLDivElement>(null);
  useScrollEdges(ref);
  return (
    <div data-testid="parent">
      <div ref={ref} data-testid="scroller"><table /></div>
    </div>
  );
};

/** jsdom has no layout, so the sizes a browser would measure are set by hand. */
const setSizes = (element: HTMLElement, sizes: Record<string, number>) => {
  Object.entries(sizes).forEach(([name, value]) => {
    Object.defineProperty(element, name, { configurable: true, value, writable: true });
  });
};

// A 500px wide box over 1000px of content, 300px tall over 800px, with 15px scrollbars.
const overflowing = {
  clientWidth: 485, offsetWidth: 500, scrollWidth: 1000, clientHeight: 285, offsetHeight: 300,
};

describe('useScrollEdges', () => {
  beforeEach(() => {
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const scrollTo = (element: HTMLElement, scrollLeft: number, scrollTop: number) => {
    setSizes(element, { scrollLeft, scrollTop });
    fireEvent.scroll(element);
  };

  it('marks nothing when the content fits', () => {
    render(<Scroller />);
    const scroller = screen.getByTestId('scroller');
    expect(scroller).not.toHaveAttribute('data-scrolled-x');
    expect(scroller).not.toHaveAttribute('data-scrolled-y');
    expect(scroller).not.toHaveAttribute('data-more-right');
  });

  it('marks more on the right at the start, and only the left side once scrolled to the end', () => {
    render(<Scroller />);
    const scroller = screen.getByTestId('scroller');
    setSizes(scroller, overflowing);

    scrollTo(scroller, 0, 0);
    expect(scroller).toHaveAttribute('data-more-right');
    expect(scroller).not.toHaveAttribute('data-scrolled-x');

    scrollTo(scroller, 200, 0);
    expect(scroller).toHaveAttribute('data-more-right');
    expect(scroller).toHaveAttribute('data-scrolled-x');

    scrollTo(scroller, 515, 0);
    expect(scroller).not.toHaveAttribute('data-more-right');
    expect(scroller).toHaveAttribute('data-scrolled-x');
  });

  it('marks scrolling down, and clears it back at the top', () => {
    render(<Scroller />);
    const scroller = screen.getByTestId('scroller');
    setSizes(scroller, overflowing);

    scrollTo(scroller, 0, 120);
    expect(scroller).toHaveAttribute('data-scrolled-y');
    scrollTo(scroller, 0, 0);
    expect(scroller).not.toHaveAttribute('data-scrolled-y');
  });

  it('gives the parent the size of the scrollbars', () => {
    render(<Scroller />);
    const scroller = screen.getByTestId('scroller');
    setSizes(scroller, overflowing);
    scrollTo(scroller, 0, 0);
    const parent = screen.getByTestId('parent');
    expect(parent.style.getPropertyValue('--scrollbar-width')).toBe('15px');
    expect(parent.style.getPropertyValue('--scrollbar-height')).toBe('15px');
  });

  it('stops following the scroll once unmounted', () => {
    const { unmount } = render(<Scroller />);
    const scroller = screen.getByTestId('scroller');
    setSizes(scroller, overflowing);
    unmount();
    scrollTo(scroller, 200, 0);
    expect(scroller).not.toHaveAttribute('data-scrolled-x');
  });
});

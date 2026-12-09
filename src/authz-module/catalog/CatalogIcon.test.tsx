import { render } from '@testing-library/react';
import { Icon } from '@openedx/paragon';
import {
  Add, HelpOutline, Institution, Place, Tag, Visibility,
} from '@openedx/paragon/icons';

import CatalogIcon from './CatalogIcon';

describe('CatalogIcon', () => {
  it.each([
    { name: 'visibility', icon: Visibility },
    { name: 'institution', icon: Institution },
    { name: 'place', icon: Place },
    { name: 'add', icon: Add },
    { name: 'tag', icon: Tag },
    { name: 'help_outline', icon: HelpOutline },
  ])('renders the mapped Paragon icon for $name', ({ name, icon }) => {
    const { container: expected } = render(<Icon src={icon} size="sm" />);

    const { container } = render(<CatalogIcon name={name} size="sm" />);

    expect(container.innerHTML).toBe(expected.innerHTML);
  });

  it('renders the same icon for repeated identifiers', () => {
    const { container: expected } = render(<Icon src={Visibility} size="sm" />);

    const { container } = render(
      <>
        <CatalogIcon name="visibility" size="sm" />
        <CatalogIcon name="visibility" size="sm" />
      </>,
    );

    expect(container.innerHTML).toBe(expected.innerHTML.repeat(2));
  });

  it.each(['not_an_authz_icon', '../index', 'RemoveRedEye', 'remove_red_eye'])(
    'keeps an empty icon in place for an unmapped identifier (%s)',
    (name) => {
      const { container } = render(<CatalogIcon name={name} size="sm" />);

      expect(container.querySelector('.pgn__icon')).toBeInTheDocument();
      expect(container.querySelector('svg')).not.toBeInTheDocument();
    },
  );

  it('renders nothing when the catalog sends no icon', () => {
    const { container } = render(<CatalogIcon name={null} />);

    expect(container).toBeEmptyDOMElement();
  });
});

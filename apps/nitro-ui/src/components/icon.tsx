import { Image } from 'nitro-ui-renderer'
import { useCSSVariable } from 'uniwind'
import arrowDownToSquare from '../../assets/icons/arrow-down-to-square.svg'
import bell from '../../assets/icons/bell.svg'
import creditCard from '../../assets/icons/credit-card.svg'
import globe from '../../assets/icons/globe.svg'
import palette from '../../assets/icons/palette.svg'
import person from '../../assets/icons/person.svg'
import personFill from '../../assets/icons/person-fill.svg'
import bellFill from '../../assets/icons/bell-fill.svg'
import check from '../../assets/icons/check.svg'
import circleInfoFill from '../../assets/icons/circle-info-fill.svg'
import heartFill from '../../assets/icons/heart-fill.svg'
import listUl from '../../assets/icons/list-ul.svg'
import moon from '../../assets/icons/moon.svg'
import paperClip from '../../assets/icons/paper-clip.svg'
import plus from '../../assets/icons/plus.svg'
import starFill from '../../assets/icons/star-fill.svg'
import sun from '../../assets/icons/sun.svg'
import trash from '../../assets/icons/trash.svg'
import xMark from '../../assets/icons/x-mark.svg'
import eye from '../../assets/icons/eye.svg'
import eyeSlash from '../../assets/icons/eye-slash.svg'
import lock from '../../assets/icons/lock.svg'
import floppyDisc from '../../assets/icons/floppy-disc.svg'
import hardDrive from '../../assets/icons/hard-drive.svg'
import heroLogo from '../../assets/icons/hero-logo.svg'
import shieldCheck from '../../assets/icons/shield-check.svg'
import shieldExclamation from '../../assets/icons/shield-exclamation.svg'

import box from '../../assets/icons/box.svg'
import minus from '../../assets/icons/minus.svg'
import planetEarth from '../../assets/icons/planet-earth.svg'
import receipt from '../../assets/icons/receipt.svg'
import shoppingBag from '../../assets/icons/shopping-bag.svg'
import magnifier from '../../assets/icons/magnifier.svg'
import rocket from '../../assets/icons/rocket.svg'
import squareArticle from '../../assets/icons/square-article.svg'
import thunderboltFill from '../../assets/icons/thunderbolt-fill.svg'

/** SVG paths copied from example/src/components/icons (the React Native example). */
const icons = {
  magnifier,
  rocket,
  'square-article': squareArticle,
  'thunderbolt-fill': thunderboltFill,
  'arrow-down-to-square': arrowDownToSquare,
  bell: bell,
  'credit-card': creditCard,
  globe: globe,
  palette: palette,
  person: person,
  'person-fill': personFill,
  'bell-fill': bellFill,
  check,
  'circle-info-fill': circleInfoFill,
  'heart-fill': heartFill,
  'list-ul': listUl,
  moon,
  'paper-clip': paperClip,
  plus,
  'star-fill': starFill,
  sun,
  trash,
  'x-mark': xMark,
  eye,
  'eye-slash': eyeSlash,
  lock,
  'floppy-disc': floppyDisc,
  'hard-drive': hardDrive,
  'hero-logo': heroLogo,
  'shield-check': shieldCheck,
  'shield-exclamation': shieldExclamation,
  box,
  minus,
  'planet-earth': planetEarth,
  receipt,
  'shopping-bag': shoppingBag,
}

export type IconName = keyof typeof icons

type IconProps = {
  name: IconName
  size?: number
  /** A heroui-native theme color, e.g. `accent-foreground` (reads `--color-<color>`). */
  color?: string
}

/**
 * Equivalent of the RN example's `<XIcon colorClassName="accent-…" />`:
 * the SVG is tinted with a theme color resolved by Uniwind.
 */
export function Icon({ name, size = 16, color = 'foreground' }: IconProps) {
  const tintColor = useCSSVariable(`--color-${color}`)
  return (
    <Image
      image={icons[name]}
      resizeMode="contain"
      layout={{ width: size, height: size }}
      style={{ tintColor: typeof tintColor === 'string' ? tintColor : undefined }}
    />
  )
}

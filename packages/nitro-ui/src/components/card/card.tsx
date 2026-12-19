import { View } from 'nitro-ui-renderer';
import { HeroText } from '../../helpers/internal/components';
import { Surface } from '../surface';
import { DISPLAY_NAME } from './card.constants';
import { cardClassNames } from './card.styles';
import type {
  CardBodyProps,
  CardDescriptionProps,
  CardFooterProps,
  CardHeaderProps,
  CardRootProps,
  CardTitleProps,
} from './card.types';

function CardRoot({ className, ...rest }: CardRootProps) {
  return <Surface className={cardClassNames.root({ className })} {...rest} />;
}

function CardHeader({ className, ...rest }: CardHeaderProps) {
  return <View className={cardClassNames.header({ className })} {...rest} />;
}

function CardBody({ className, ...rest }: CardBodyProps) {
  return <View className={cardClassNames.body({ className })} {...rest} />;
}

function CardFooter({ className, ...rest }: CardFooterProps) {
  return <View className={cardClassNames.footer({ className })} {...rest} />;
}

function CardTitle({ className, ...rest }: CardTitleProps) {
  return <HeroText className={cardClassNames.label({ className })} {...rest} />;
}

function CardDescription({ className, ...rest }: CardDescriptionProps) {
  return <HeroText className={cardClassNames.description({ className })} {...rest} />;
}

CardRoot.displayName = DISPLAY_NAME.CARD_ROOT;
CardHeader.displayName = DISPLAY_NAME.CARD_HEADER;
CardBody.displayName = DISPLAY_NAME.CARD_BODY;
CardFooter.displayName = DISPLAY_NAME.CARD_FOOTER;
CardTitle.displayName = DISPLAY_NAME.CARD_TITLE;
CardDescription.displayName = DISPLAY_NAME.CARD_DESCRIPTION;

const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
  Title: CardTitle,
  Description: CardDescription,
});

export default Card;

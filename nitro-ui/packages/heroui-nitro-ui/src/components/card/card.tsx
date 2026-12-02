import { View } from 'nitro-ui-renderer';
import { cn } from '../../helpers/cn';
import type { TextProps, ViewProps } from '../../helpers/types';
import { Surface, type SurfaceProps } from '../surface/surface';
import { HeroText } from '../../helpers/hero-text';

// Mirrors src/components/card (root/body/footer have no base classes there).

function CardRoot({ className, ...rest }: SurfaceProps) {
  return <Surface className={cn('gap-3', className)} {...rest} />;
}

function CardHeader({ className, ...rest }: ViewProps) {
  return <View className={cn('card__header', className)} {...rest} />;
}

function CardBody({ className, ...rest }: ViewProps) {
  return <View className={className} {...rest} />;
}

function CardFooter({ className, ...rest }: ViewProps) {
  return <View className={cn('flex-row gap-2', className)} {...rest} />;
}

function CardTitle({ className, ...rest }: TextProps) {
  return <HeroText className={cn('card__label', className)} {...rest} />;
}

function CardDescription({ className, ...rest }: TextProps) {
  return <HeroText className={cn('card__description', className)} {...rest} />;
}

export const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
  Title: CardTitle,
  Description: CardDescription,
});

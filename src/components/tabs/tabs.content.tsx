import { Content } from '../../primitives/tabs';
import { DISPLAY_NAME } from './tabs.constants';
import { tabsClassNames } from './tabs.styles';
import type { TabsContentProps } from './tabs.types';

export function TabsContent({ className, ...props }: TabsContentProps) {
  return (
    <Content {...props} className={tabsClassNames.content({ className })} />
  );
}

TabsContent.displayName = DISPLAY_NAME.CONTENT;

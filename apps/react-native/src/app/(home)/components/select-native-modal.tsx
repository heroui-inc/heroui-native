import { useLingui } from '@lingui/react/macro';
import { Label, PortalScope } from 'heroui-native';
import { View } from 'react-native';
import { SelectButtonTrigger } from '../../../components/select/select-button-trigger';

export default function SelectNativeModalScreen() {
  const { t } = useLingui();

  return (
    <PortalScope>
      <View className="pt-24 px-5">
        <Label className="ms-1.5 mb-1" isRequired>
          {t`State`}
        </Label>
        <SelectButtonTrigger />
      </View>
    </PortalScope>
  );
}

import { Trans } from "@lingui/react/macro";
import { Lock } from "lucide-react-native";
import type { FC } from "react";
import { Text, View } from "react-native";
import { Card, CardContent } from "@/components/ui/card";
import { useThemeColors } from "@/lib/theme";

/**
 * Informational only: the app must not link to the web checkout or prompt a
 * purchase (App Store guideline 3.1.1), so this states what Pro includes
 * without a call to action.
 */
export const ProPlaceholder: FC = () => {
  const colors = useThemeColors();

  return (
    <Card>
      <CardContent className="items-center py-6">
        <View className="mb-3 rounded-full bg-muted p-3">
          <Lock color={colors.mutedForeground} size={24} />
        </View>
        <Text className="font-semibold text-foreground text-lg">
          <Trans>Insights</Trans>
        </Text>
        <Text className="mt-1 text-center text-muted-foreground text-sm">
          <Trans>
            Retention rate, workload forecast, difficult words, and more are
            part of Bahar Pro.
          </Trans>
        </Text>
      </CardContent>
    </Card>
  );
};

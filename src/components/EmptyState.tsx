import { Button } from 'heroui-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

export type EmptyStateAction = {
  label: string;
  onPress: () => void;
};

export type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  description: string;
  primaryAction?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
};

export function EmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center bg-background px-6 py-10">
      <View className="mb-4">{icon}</View>
      <Text
        accessibilityRole="header"
        className="text-center font-display text-xl text-foreground"
      >
        {title}
      </Text>
      <Text className="mt-2 max-w-xs text-center font-sans text-sm text-muted">
        {description}
      </Text>
      {(primaryAction || secondaryAction) && (
        <View className="mt-6 w-full max-w-xs gap-2.5">
          {primaryAction && (
            <Button
              variant="primary"
              size="lg"
              onPress={primaryAction.onPress}
              className="min-h-12 w-full rounded-2xl"
            >
              {primaryAction.label}
            </Button>
          )}
          {secondaryAction && (
            <Button
              variant="secondary"
              size="lg"
              onPress={secondaryAction.onPress}
              className="min-h-12 w-full rounded-2xl"
            >
              {secondaryAction.label}
            </Button>
          )}
        </View>
      )}
    </View>
  );
}

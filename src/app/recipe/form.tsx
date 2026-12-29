import {
  ArrowLeft,
  Camera,
  CircleAlert,
  Image as ImageIcon,
  Plus,
  Trash2,
} from '@sketchyicons/react-native';
import { useForm } from '@tanstack/react-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NotificationFeedbackType, notificationAsync } from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Button,
  FieldError,
  Input,
  Label,
  SkeletonGroup,
  TextArea,
  TextField,
} from 'heroui-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';
import { CategoryChips } from '@/components/CategoryChips';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import {
  createEmptyRecipeDraft,
  draftToRecipeFormValues,
  type RecipeFormDraft,
  readFieldError,
  recipeDraftSchema,
  recipeToDraft,
} from '@/lib/recipeFormHelpers';
import { RECIPE_CATEGORIES } from '@/lib/validation';
import {
  captureRecipePhoto,
  pickRecipePhotoFromGallery,
  saveImagePermanently,
} from '@/services/imageStorage';
import {
  createRecipe,
  getRecipe,
  RECIPE_QUERY_KEYS,
  updateRecipe,
} from '@/services/recipeService';

export default function RecipeFormScreen() {
  const params = useLocalSearchParams<{ recipeId?: string }>();
  const parsedId = params.recipeId ? Number(params.recipeId) : null;
  const editingRecipeId =
    parsedId !== null && Number.isInteger(parsedId) && parsedId > 0
      ? parsedId
      : null;

  const [foregroundValue, dangerValue] = useCSSVariable([
    '--color-foreground',
    '--color-danger',
  ]);
  const foregroundColor =
    typeof foregroundValue === 'string' ? foregroundValue : undefined;
  const dangerColor = typeof dangerValue === 'string' ? dangerValue : undefined;

  const existingRecipeQuery = useQuery({
    queryKey: RECIPE_QUERY_KEYS.detail(editingRecipeId ?? 0),
    queryFn: () => getRecipe(editingRecipeId ?? 0),
    enabled: editingRecipeId !== null,
  });

  if (editingRecipeId !== null && existingRecipeQuery.isLoading) {
    return (
      <View className="flex-1 bg-background">
        <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
          <View className="flex-row items-center gap-3 border-b border-border px-4 py-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => router.back()}
              className="min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface active:opacity-80"
            >
              <ArrowLeft size={20} color={foregroundColor} />
            </Pressable>
            <Text
              accessibilityRole="header"
              className="flex-1 font-display text-xl text-foreground"
            >
              Edit Recipe
            </Text>
          </View>
          <View className="flex-1 gap-4 px-4 pt-4">
            <SkeletonGroup isLoading variant="none" className="gap-4">
              <SkeletonGroup.Item className="aspect-[4/3] w-full rounded-2xl bg-surface-secondary" />
              <SkeletonGroup.Item className="h-12 w-full rounded-2xl bg-surface-secondary" />
              <SkeletonGroup.Item className="h-12 w-full rounded-2xl bg-surface-secondary" />
            </SkeletonGroup>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  if (
    editingRecipeId !== null &&
    (existingRecipeQuery.isError || !existingRecipeQuery.data)
  ) {
    return (
      <View className="flex-1 bg-background">
        <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
          <View className="px-4 pt-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => router.back()}
              className="min-h-11 min-w-11 items-center justify-center self-start rounded-full border border-border bg-surface active:opacity-80"
            >
              <ArrowLeft size={20} color={foregroundColor} />
            </Pressable>
          </View>
          <EmptyState
            icon={<CircleAlert size={40} color={dangerColor} />}
            title="Recipe not found"
            description="This recipe could not be loaded for editing."
            primaryAction={{
              label: 'Go Back',
              onPress: () => router.back(),
            }}
          />
        </SafeAreaView>
      </View>
    );
  }

  const existingRecipe = existingRecipeQuery.data ?? null;
  const initialDraft = existingRecipe
    ? recipeToDraft(existingRecipe)
    : createEmptyRecipeDraft();

  return (
    <RecipeFormEditor
      key={existingRecipe ? `edit-${existingRecipe.id}` : 'create'}
      initialDraft={initialDraft}
      editingRecipeId={editingRecipeId}
    />
  );
}

function RequiredFieldLabel({ label }: { label: string }) {
  return (
    <Text className="font-sans-semibold text-sm text-foreground">
      {label}
      <Text className="text-danger"> *</Text>
    </Text>
  );
}

type RecipeFormEditorProps = {
  initialDraft: RecipeFormDraft;
  editingRecipeId: number | null;
};

function RecipeFormEditor({
  initialDraft,
  editingRecipeId,
}: RecipeFormEditorProps) {
  const queryClient = useQueryClient();
  const isEditing = editingRecipeId !== null;
  const [photoNotice, setPhotoNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);
  const [isDiscardDialogOpen, setIsDiscardDialogOpen] = useState(false);
  const [ingredientKeys, setIngredientKeys] = useState<string[]>(() =>
    initialDraft.ingredients.map(
      (_ingredient, index) => `ingredient-init-${index}`,
    ),
  );
  const [stepKeys, setStepKeys] = useState<string[]>(() =>
    initialDraft.steps.map((_step, index) => `step-init-${index}`),
  );
  const [nextKeyId, setNextKeyId] = useState(1);

  const [foregroundValue, mutedValue, accentForegroundValue, dangerValue] =
    useCSSVariable([
      '--color-foreground',
      '--color-muted',
      '--color-accent-foreground',
      '--color-danger',
    ]);
  const foregroundColor =
    typeof foregroundValue === 'string' ? foregroundValue : undefined;
  const mutedColor = typeof mutedValue === 'string' ? mutedValue : undefined;
  const accentForegroundColor =
    typeof accentForegroundValue === 'string'
      ? accentForegroundValue
      : undefined;
  const dangerColor = typeof dangerValue === 'string' ? dangerValue : undefined;

  const availableCategories = useMemo(() => {
    const baseCategories: string[] = [...RECIPE_CATEGORIES];
    if (
      initialDraft.category.length > 0 &&
      !baseCategories.includes(initialDraft.category)
    ) {
      return [initialDraft.category, ...baseCategories];
    }
    return baseCategories;
  }, [initialDraft.category]);

  const saveMutation = useMutation({
    mutationFn: async (draft: RecipeFormDraft) => {
      const persistedUri = draft.imageUri
        ? await saveImagePermanently(draft.imageUri)
        : null;
      const values = draftToRecipeFormValues({
        ...draft,
        imageUri: persistedUri,
      });

      if (editingRecipeId !== null) {
        return updateRecipe(editingRecipeId, values);
      }
      return createRecipe(values);
    },
    onSuccess: (savedRecipe) => {
      void queryClient.invalidateQueries({ queryKey: RECIPE_QUERY_KEYS.all });
      void queryClient.invalidateQueries({
        queryKey: RECIPE_QUERY_KEYS.detail(savedRecipe.id),
      });
      void notificationAsync(NotificationFeedbackType.Success);
      router.back();
    },
    onError: (error) => {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Could not save this recipe. Please try again.',
      );
    },
  });

  const form = useForm({
    defaultValues: initialDraft,
    validators: {
      onSubmit: recipeDraftSchema,
    },
    onSubmit: async ({ value }) => {
      setSaveError(null);
      await saveMutation.mutateAsync(value);
    },
  });

  const handleRequestBack = useCallback(() => {
    if (saveMutation.isPending) {
      return;
    }
    if (form.state.isDirty) {
      setIsDiscardDialogOpen(true);
      return;
    }
    router.back();
  }, [form, saveMutation.isPending]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (isDiscardDialogOpen) {
          setIsDiscardDialogOpen(false);
          return true;
        }
        if (form.state.isDirty && !saveMutation.isPending) {
          setIsDiscardDialogOpen(true);
          return true;
        }
        return false;
      },
    );
    return () => {
      subscription.remove();
    };
  }, [form, isDiscardDialogOpen, saveMutation.isPending]);

  const handleCapturePhoto = async () => {
    setPhotoNotice(null);
    setIsPickingPhoto(true);
    try {
      const result = await captureRecipePhoto();
      if (result.status === 'granted') {
        form.setFieldValue('imageUri', result.uri);
      } else if (result.status === 'denied') {
        setPhotoNotice(
          result.canAskAgain
            ? 'Camera permission is required to take a photo. You can still choose one from your gallery.'
            : 'Camera access is disabled in system settings. Choose a photo from your gallery or save without one.',
        );
      }
    } catch {
      setPhotoNotice('Could not open the camera. Please try the gallery.');
    } finally {
      setIsPickingPhoto(false);
    }
  };

  const handlePickFromGallery = async () => {
    setPhotoNotice(null);
    setIsPickingPhoto(true);
    try {
      const result = await pickRecipePhotoFromGallery();
      if (result.status === 'granted') {
        form.setFieldValue('imageUri', result.uri);
      } else if (result.status === 'denied') {
        setPhotoNotice(
          'Photo library permission was denied. You can still save this recipe without a photo.',
        );
      }
    } catch {
      setPhotoNotice('Could not open the gallery. Please try again.');
    } finally {
      setIsPickingPhoto(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View className="flex-row items-center gap-3 border-b border-border px-4 py-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={handleRequestBack}
              className="min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface active:opacity-80"
            >
              <ArrowLeft size={20} color={foregroundColor} />
            </Pressable>
            <Text
              accessibilityRole="header"
              className="flex-1 font-display text-xl text-foreground"
            >
              {isEditing ? 'Edit Recipe' : 'Add Recipe'}
            </Text>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-5 px-4 pt-4 pb-10"
          >
            <form.Field name="imageUri">
              {(field) => {
                const currentUri = field.state.value;
                return (
                  <View className="gap-3">
                    <Text className="font-sans-semibold text-sm text-foreground">
                      Dish Photo
                    </Text>

                    {currentUri ? (
                      <View className="gap-2.5">
                        <View className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-surface-secondary">
                          <Image
                            source={{ uri: currentUri }}
                            contentFit="cover"
                            style={{ width: '100%', height: '100%' }}
                          />
                        </View>
                        <View className="flex-row gap-2">
                          <Button
                            variant="secondary"
                            isDisabled={isPickingPhoto}
                            onPress={() => {
                              void handleCapturePhoto();
                            }}
                            className="min-h-11 flex-1 rounded-2xl"
                          >
                            <Camera size={16} color={foregroundColor} />
                            <Button.Label>Replace</Button.Label>
                          </Button>
                          <Button
                            variant="secondary"
                            isDisabled={isPickingPhoto}
                            onPress={() => {
                              void handlePickFromGallery();
                            }}
                            className="min-h-11 flex-1 rounded-2xl"
                          >
                            <ImageIcon size={16} color={foregroundColor} />
                            <Button.Label>Gallery</Button.Label>
                          </Button>
                          <Button
                            variant="danger-soft"
                            accessibilityRole="button"
                            accessibilityLabel="Remove photo"
                            isDisabled={isPickingPhoto}
                            onPress={() => field.handleChange(null)}
                            className="min-h-11 rounded-2xl px-4"
                          >
                            <Trash2 size={16} color={dangerColor} />
                          </Button>
                        </View>
                      </View>
                    ) : (
                      <View className="items-center gap-3 rounded-2xl border border-border bg-surface-secondary p-5">
                        <Camera size={32} color={mutedColor} />
                        <Text className="text-center font-sans text-sm text-muted">
                          Snap a photo of your dish or pick one from your
                          gallery.
                        </Text>
                        <View className="w-full flex-row gap-2.5">
                          <Button
                            variant="primary"
                            isDisabled={isPickingPhoto}
                            onPress={() => {
                              void handleCapturePhoto();
                            }}
                            className="min-h-12 flex-1 rounded-2xl"
                          >
                            <Camera size={18} color={accentForegroundColor} />
                            <Button.Label>Take Photo</Button.Label>
                          </Button>
                          <Button
                            variant="secondary"
                            isDisabled={isPickingPhoto}
                            onPress={() => {
                              void handlePickFromGallery();
                            }}
                            className="min-h-12 flex-1 rounded-2xl"
                          >
                            <ImageIcon size={18} color={foregroundColor} />
                            <Button.Label>Gallery</Button.Label>
                          </Button>
                        </View>
                      </View>
                    )}

                    {photoNotice && (
                      <View
                        accessibilityRole="alert"
                        accessibilityLiveRegion="polite"
                        className="rounded-2xl bg-warning-soft px-4 py-3"
                      >
                        <Text className="font-sans-medium text-xs text-warning-soft-foreground">
                          {photoNotice}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              }}
            </form.Field>

            <form.Field name="title">
              {(field) => {
                const errorMessage = readFieldError(field.state.meta.errors);
                return (
                  <TextField isRequired isInvalid={Boolean(errorMessage)}>
                    <Label>Title</Label>
                    <Input
                      placeholder="e.g. Garlic Butter Chicken Rice"
                      value={field.state.value}
                      onChangeText={field.handleChange}
                      onBlur={field.handleBlur}
                    />
                    {errorMessage && <FieldError>{errorMessage}</FieldError>}
                  </TextField>
                );
              }}
            </form.Field>

            <form.Field name="category">
              {(field) => {
                const errorMessage = readFieldError(field.state.meta.errors);
                return (
                  <View className="gap-2">
                    <RequiredFieldLabel label="Category" />
                    <View className="-mx-4">
                      <CategoryChips
                        categories={availableCategories}
                        selectedCategory={field.state.value}
                        onSelectCategory={field.handleChange}
                      />
                    </View>
                    {errorMessage && (
                      <Text className="font-sans-medium text-xs text-danger">
                        {errorMessage}
                      </Text>
                    )}
                  </View>
                );
              }}
            </form.Field>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <form.Field name="cookingTimeText">
                  {(field) => {
                    const errorMessage = readFieldError(
                      field.state.meta.errors,
                    );
                    return (
                      <TextField isRequired isInvalid={Boolean(errorMessage)}>
                        <Label>Cooking Time (min)</Label>
                        <Input
                          placeholder="30"
                          keyboardType="number-pad"
                          value={field.state.value}
                          onChangeText={field.handleChange}
                          onBlur={field.handleBlur}
                        />
                        {errorMessage && (
                          <FieldError>{errorMessage}</FieldError>
                        )}
                      </TextField>
                    );
                  }}
                </form.Field>
              </View>

              <View className="flex-1">
                <form.Field name="servingsText">
                  {(field) => {
                    const errorMessage = readFieldError(
                      field.state.meta.errors,
                    );
                    return (
                      <TextField isInvalid={Boolean(errorMessage)}>
                        <Label>Servings</Label>
                        <Input
                          placeholder="1"
                          keyboardType="number-pad"
                          value={field.state.value}
                          onChangeText={field.handleChange}
                          onBlur={field.handleBlur}
                        />
                        {errorMessage && (
                          <FieldError>{errorMessage}</FieldError>
                        )}
                      </TextField>
                    );
                  }}
                </form.Field>
              </View>
            </View>

            <form.Field name="ingredients" mode="array">
              {(field) => {
                const listError = readFieldError(field.state.meta.errors);
                return (
                  <View className="gap-3">
                    <RequiredFieldLabel label="Ingredients" />

                    {field.state.value.map((ingredient, index) => (
                      <View
                        key={
                          ingredientKeys[index] ??
                          `ingredient-fallback-${index}`
                        }
                        className="flex-row items-start gap-2"
                      >
                        <View className="flex-[1.4]">
                          <form.Field name={`ingredients[${index}].name`}>
                            {(nameField) => {
                              const errorMessage = readFieldError(
                                nameField.state.meta.errors,
                              );
                              return (
                                <TextField isInvalid={Boolean(errorMessage)}>
                                  <Input
                                    accessibilityLabel={`Ingredient ${index + 1} name`}
                                    placeholder="Ingredient name"
                                    value={nameField.state.value}
                                    onChangeText={nameField.handleChange}
                                    onBlur={nameField.handleBlur}
                                  />
                                  {errorMessage && (
                                    <FieldError>{errorMessage}</FieldError>
                                  )}
                                </TextField>
                              );
                            }}
                          </form.Field>
                        </View>

                        <View className="flex-1">
                          <form.Field name={`ingredients[${index}].measure`}>
                            {(measureField) => (
                              <TextField>
                                <Input
                                  accessibilityLabel={`Ingredient ${index + 1} measure`}
                                  placeholder="Measure"
                                  value={measureField.state.value}
                                  onChangeText={measureField.handleChange}
                                  onBlur={measureField.handleBlur}
                                />
                              </TextField>
                            )}
                          </form.Field>
                        </View>

                        {field.state.value.length > 1 && (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ingredient ${ingredient.name || index + 1}`}
                            onPress={() => {
                              setIngredientKeys((current) =>
                                current.filter(
                                  (_key, keyIndex) => keyIndex !== index,
                                ),
                              );
                              field.removeValue(index);
                            }}
                            className="min-h-11 min-w-11 items-center justify-center rounded-2xl bg-danger-soft active:opacity-80"
                          >
                            <Trash2 size={16} color={dangerColor} />
                          </Pressable>
                        )}
                      </View>
                    ))}

                    {listError && (
                      <Text className="font-sans-medium text-xs text-danger">
                        {listError}
                      </Text>
                    )}

                    <Button
                      variant="secondary"
                      accessibilityLabel="Add ingredient"
                      onPress={() => {
                        setIngredientKeys((current) => [
                          ...current,
                          `ingredient-${nextKeyId}`,
                        ]);
                        setNextKeyId((current) => current + 1);
                        field.pushValue({ name: '', measure: '' });
                      }}
                      className="min-h-11 rounded-2xl"
                    >
                      <Plus size={16} color={foregroundColor} />
                      <Button.Label>Add Ingredient</Button.Label>
                    </Button>
                  </View>
                );
              }}
            </form.Field>

            <form.Field name="steps" mode="array">
              {(field) => {
                const listError = readFieldError(field.state.meta.errors);
                return (
                  <View className="gap-3">
                    <RequiredFieldLabel label="Cooking Steps" />

                    {field.state.value.map((_step, index) => (
                      <View
                        key={stepKeys[index] ?? `step-fallback-${index}`}
                        className="flex-row items-start gap-2"
                      >
                        <View className="mt-2 h-7 w-7 items-center justify-center rounded-full bg-surface-secondary">
                          <Text className="font-sans-extrabold text-xs text-foreground tabular-nums">
                            {index + 1}
                          </Text>
                        </View>

                        <View className="flex-1">
                          <form.Field name={`steps[${index}]`}>
                            {(stepField) => {
                              const errorMessage = readFieldError(
                                stepField.state.meta.errors,
                              );
                              return (
                                <TextField isInvalid={Boolean(errorMessage)}>
                                  <TextArea
                                    accessibilityLabel={`Cooking step ${index + 1}`}
                                    placeholder={`Describe step ${index + 1}...`}
                                    value={stepField.state.value}
                                    onChangeText={stepField.handleChange}
                                    onBlur={stepField.handleBlur}
                                  />
                                  {errorMessage && (
                                    <FieldError>{errorMessage}</FieldError>
                                  )}
                                </TextField>
                              );
                            }}
                          </form.Field>
                        </View>

                        {field.state.value.length > 1 && (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Remove step ${index + 1}`}
                            onPress={() => {
                              setStepKeys((current) =>
                                current.filter(
                                  (_key, keyIndex) => keyIndex !== index,
                                ),
                              );
                              field.removeValue(index);
                            }}
                            className="min-h-11 min-w-11 items-center justify-center rounded-2xl bg-danger-soft active:opacity-80"
                          >
                            <Trash2 size={16} color={dangerColor} />
                          </Pressable>
                        )}
                      </View>
                    ))}

                    {listError && (
                      <Text className="font-sans-medium text-xs text-danger">
                        {listError}
                      </Text>
                    )}

                    <Button
                      variant="secondary"
                      accessibilityLabel="Add cooking step"
                      onPress={() => {
                        setStepKeys((current) => [
                          ...current,
                          `step-${nextKeyId}`,
                        ]);
                        setNextKeyId((current) => current + 1);
                        field.pushValue('');
                      }}
                      className="min-h-11 rounded-2xl"
                    >
                      <Plus size={16} color={foregroundColor} />
                      <Button.Label>Add Step</Button.Label>
                    </Button>
                  </View>
                );
              }}
            </form.Field>

            {saveError && (
              <View
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                className="rounded-2xl bg-danger-soft px-4 py-3"
              >
                <Text className="font-sans-medium text-xs text-danger-soft-foreground">
                  {saveError}
                </Text>
              </View>
            )}

            <Button
              variant="primary"
              size="lg"
              isDisabled={saveMutation.isPending || isPickingPhoto}
              onPress={() => {
                void form.handleSubmit();
              }}
              className="mt-2 min-h-12 w-full rounded-2xl"
            >
              {saveMutation.isPending
                ? 'Saving...'
                : isEditing
                  ? 'Update Recipe'
                  : 'Save Recipe'}
            </Button>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <ConfirmDialog
        isOpen={isDiscardDialogOpen}
        title="Discard changes?"
        description="You have unsaved changes. Leaving now will lose your draft."
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
        isDestructive
        onConfirm={() => {
          setIsDiscardDialogOpen(false);
          router.back();
        }}
        onClose={() => setIsDiscardDialogOpen(false)}
      />
    </View>
  );
}

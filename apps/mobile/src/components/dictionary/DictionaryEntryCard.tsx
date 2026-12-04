/**
 * Dictionary entry card component.
 *
 * Displays a dictionary entry with expandable details.
 */

import { cn } from "@bahar/design-system";
import type { SelectDictionaryEntry } from "@bahar/drizzle-user-db-schemas";
import { Trans, useLingui } from "@lingui/react/macro";
import * as Sentry from "@sentry/react-native";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { ChevronDown, Edit, Share2 } from "lucide-react-native";
import { type FC, memo, useEffect } from "react";
import { Pressable, Share, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Checkbox } from "@/components/ui/checkbox";
import { dictionaryEntriesTable } from "@/lib/db/operations";
import { useThemeColors } from "@/lib/theme";
import { HighlightText } from "./HighlightText";
import { ReviewHistory } from "./ReviewHistory";

/**
 * Width of the card's trailing slot: share + edit + chevron. Fixed so the
 * checkbox that replaces them in selection mode occupies exactly the same space.
 */
const ACTIONS_SLOT_WIDTH = 86;

interface DictionaryEntryCardProps {
  entry: SelectDictionaryEntry;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
  searchQuery?: string;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
}

const useWordTypeLabels = (): Record<SelectDictionaryEntry["type"], string> => {
  const { t } = useLingui();
  return {
    ism: t`Ism`,
    "fi'l": t`Fi'l`,
    harf: t`Harf`,
    expression: t`Expression`,
  };
};

const useGenderLabels = (): Record<"masculine" | "feminine", string> => {
  const { t } = useLingui();
  return {
    masculine: t`Masculine`,
    feminine: t`Feminine`,
  };
};

const ShareButton: FC<{
  word: string;
  translation: string;
}> = ({ word, translation }) => {
  const colors = useThemeColors();
  const handleShare = async () => {
    try {
      await Share.share({
        message: `${word} - ${translation}`,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // User cancelled or error
    }
  };

  return (
    <Pressable
      className="rounded-md p-2 active:bg-primary/10"
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      onPress={handleShare}
    >
      <Share2 color={colors.mutedForeground} size={18} />
    </Pressable>
  );
};

interface ExpandedDetailsProps {
  id: string;
  document: Pick<
    SelectDictionaryEntry,
    "type" | "root" | "tags" | "definition"
  >;
}

const ExpandedDetails: FC<ExpandedDetailsProps> = ({ id, document }) => {
  const wordTypeLabels = useWordTypeLabels();
  const genderLabels = useGenderLabels();

  const { data: fullEntry } = useQuery({
    queryKey: [...dictionaryEntriesTable.entry.cacheOptions.queryKey, id],
    queryFn: () => dictionaryEntriesTable.entry.query(id),
  });

  const hasDefinition = document.definition;
  const hasRoot = document.root && document.root.length > 0;
  const hasTags = document.tags && document.tags.length > 0;
  const hasExamples = fullEntry?.examples && fullEntry.examples.length > 0;
  const ismMorphology = fullEntry?.morphology?.ism;
  const verbMorphology = fullEntry?.morphology?.verb;

  const hasIsmMorphology = Boolean(
    ismMorphology?.singular ||
      ismMorphology?.dual ||
      (ismMorphology?.plurals?.length ?? 0) > 0 ||
      ismMorphology?.gender
  );
  const hasVerbMorphology = Boolean(
    verbMorphology?.past_tense ||
      verbMorphology?.present_tense ||
      verbMorphology?.imperative ||
      verbMorphology?.form ||
      (verbMorphology?.masadir?.length ?? 0) > 0
  );

  return (
    <Animated.View
      className="mt-3 border-border/50 border-t pt-3"
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(100)}
    >
      <View className="mb-3 flex-row flex-wrap items-center gap-2">
        <View className="rounded-md bg-primary/10 px-2 py-1">
          <Text className="font-medium text-primary text-sm">
            {wordTypeLabels[document.type]}
          </Text>
        </View>
        {hasRoot && (
          <View className="rounded-md bg-muted px-2 py-1">
            <Text
              className="text-muted-foreground text-sm"
              style={{ writingDirection: "rtl" }}
            >
              {document.root!.join("\u00A0\u2011\u00A0")}
            </Text>
          </View>
        )}
      </View>

      {hasDefinition && (
        <View className="mb-3">
          <Text className="mb-1 font-medium text-muted-foreground/70 text-xs uppercase tracking-wide">
            <Trans>Definition</Trans>
          </Text>
          <Text className="text-foreground/80 text-sm">
            {document.definition}
          </Text>
        </View>
      )}

      {hasIsmMorphology && ismMorphology && (
        <View className="mb-3">
          <Text className="mb-2 font-medium text-muted-foreground/70 text-xs uppercase tracking-wide">
            <Trans>Morphology</Trans>
          </Text>
          <View className="flex-row flex-wrap gap-4">
            {ismMorphology.singular && (
              <View>
                <Text className="text-muted-foreground/70 text-xs">
                  <Trans>Singular</Trans>
                </Text>
                <Text
                  className="text-base text-foreground/80"
                  style={{ writingDirection: "rtl" }}
                >
                  {ismMorphology.singular}
                </Text>
              </View>
            )}
            {ismMorphology.dual && (
              <View>
                <Text className="text-muted-foreground/70 text-xs">
                  <Trans>Dual</Trans>
                </Text>
                <Text
                  className="text-base text-foreground/80"
                  style={{ writingDirection: "rtl" }}
                >
                  {ismMorphology.dual}
                </Text>
              </View>
            )}
            {ismMorphology.plurals && ismMorphology.plurals.length > 0 && (
              <View>
                <Text className="text-muted-foreground/70 text-xs">
                  <Trans>Plural</Trans>
                </Text>
                <Text
                  className="text-base text-foreground/80"
                  style={{ writingDirection: "rtl" }}
                >
                  {ismMorphology.plurals.map((p) => p.word).join("، ")}
                </Text>
              </View>
            )}
            {ismMorphology.gender && (
              <View>
                <Text className="text-muted-foreground/70 text-xs">
                  <Trans>Gender</Trans>
                </Text>
                <Text className="text-foreground/80">
                  {genderLabels[ismMorphology.gender]}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {hasVerbMorphology && verbMorphology && (
        <View className="mb-3">
          <Text className="mb-2 font-medium text-muted-foreground/70 text-xs uppercase tracking-wide">
            <Trans>Morphology</Trans>
          </Text>
          <View className="flex-row flex-wrap gap-4">
            {verbMorphology.past_tense && (
              <View>
                <Text className="text-muted-foreground/70 text-xs">
                  <Trans>Past</Trans>
                </Text>
                <Text
                  className="text-base text-foreground/80"
                  style={{ writingDirection: "rtl" }}
                >
                  {verbMorphology.past_tense}
                </Text>
              </View>
            )}
            {verbMorphology.present_tense && (
              <View>
                <Text className="text-muted-foreground/70 text-xs">
                  <Trans>Present</Trans>
                </Text>
                <Text
                  className="text-base text-foreground/80"
                  style={{ writingDirection: "rtl" }}
                >
                  {verbMorphology.present_tense}
                </Text>
              </View>
            )}
            {verbMorphology.imperative && (
              <View>
                <Text className="text-muted-foreground/70 text-xs">
                  <Trans>Imperative</Trans>
                </Text>
                <Text
                  className="text-base text-foreground/80"
                  style={{ writingDirection: "rtl" }}
                >
                  {verbMorphology.imperative}
                </Text>
              </View>
            )}
            {verbMorphology.form && (
              <View>
                <Text className="text-muted-foreground/70 text-xs">
                  <Trans>Form</Trans>
                </Text>
                <Text className="text-foreground/80">
                  {verbMorphology.form}
                  {verbMorphology.form_arabic &&
                    ` (${verbMorphology.form_arabic})`}
                </Text>
              </View>
            )}
            {verbMorphology.masadir && verbMorphology.masadir.length > 0 && (
              <View className="w-full">
                <Text className="text-muted-foreground/70 text-xs">
                  <Trans>Verbal nouns</Trans>
                </Text>
                <Text
                  className="text-base text-foreground/80"
                  style={{ writingDirection: "rtl" }}
                >
                  {verbMorphology.masadir.map((m) => m.word).join("، ")}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {hasExamples && (
        <View className="mb-3">
          <Text className="mb-2 font-medium text-muted-foreground/70 text-xs uppercase tracking-wide">
            <Trans>Examples</Trans>
          </Text>
          <View className="gap-2">
            {fullEntry!.examples!.slice(0, 2).map((example, i) => (
              <View
                className="rounded-lg border border-border/30 bg-muted/30 p-3"
                key={i}
              >
                <Text
                  className="text-base text-foreground/90"
                  style={{ writingDirection: "rtl" }}
                >
                  {example.sentence}
                </Text>
                {example.translation && (
                  <Text className="mt-1 text-muted-foreground text-sm">
                    {example.translation}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </View>
      )}

      {hasTags && (
        <View className="mb-3">
          <Text className="mb-2 font-medium text-muted-foreground/70 text-xs uppercase tracking-wide">
            <Trans>Tags</Trans>
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {document.tags!.map((tag) => (
              <View className="rounded-full bg-muted px-2 py-1" key={tag}>
                <Text className="text-muted-foreground text-xs">{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <ReviewHistory entryId={id} />
    </Animated.View>
  );
};

export const DictionaryEntryCard: FC<DictionaryEntryCardProps> = memo(
  ({
    entry,
    isExpanded,
    onToggleExpand,
    searchQuery = "",
    selectionMode = false,
    isSelected = false,
    onToggleSelect,
  }) => {
    const router = useRouter();
    const colors = useThemeColors();
    const rotation = useSharedValue(isExpanded ? 180 : 0);

    useEffect(() => {
      rotation.value = withTiming(isExpanded ? 180 : 0, { duration: 200 });
    }, [isExpanded]);

    const hasExpandableContent = true;

    // Matches the tick a drag gives for each row it crosses, so picking by tap
    // and picking by drag feel like the same action.
    const toggleSelection = () => {
      // Entries without an id do reach this component (see the edit handler's
      // BAH-180 guard below); selecting one would put undefined into the bulk
      // operations.
      if (!entry.id) return;

      Haptics.selectionAsync();
      onToggleSelect?.(entry.id);
    };

    // While selecting, a tap picks the word instead of expanding it -- the
    // expanded body would push the rows the user is aiming at off-screen.
    const handlePress = () => {
      if (selectionMode) {
        toggleSelection();
        return;
      }

      onToggleExpand(entry.id);
    };

    const chevronStyle = useAnimatedStyle(() => ({
      transform: [{ rotate: `${rotation.value}deg` }],
    }));

    return (
      <Pressable onPress={handlePress}>
        <View
          className={cn(
            "rounded-xl border border-border/50 bg-card p-4",
            isExpanded && "border-primary/30",
            isSelected && "border-primary bg-primary/5"
          )}
        >
          <View className="flex-row items-start justify-between">
            <View className="mr-2 flex-1">
              <HighlightText
                className="font-semibold text-2xl text-foreground"
                searchTerm={searchQuery}
                style={{ writingDirection: "rtl", textAlign: "left" }}
                text={entry.word}
              />
              <HighlightText
                className="mt-1 text-base text-muted-foreground"
                searchTerm={searchQuery}
                text={entry.translation}
              />
            </View>

            {/* Selecting swaps the row actions for a checkbox in the same
                slot, at the same width, so entering and leaving selection mode
                doesn't shove the word and translation sideways. */}
            {selectionMode && (
              <Animated.View
                className="mt-1 items-end"
                entering={FadeIn.duration(160)}
                exiting={FadeOut.duration(120)}
                style={{ width: ACTIONS_SLOT_WIDTH }}
              >
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={toggleSelection}
                />
              </Animated.View>
            )}

            <View
              className="flex-row items-center justify-end"
              style={{
                display: selectionMode ? "none" : "flex",
                width: ACTIONS_SLOT_WIDTH,
              }}
            >
              <ShareButton translation={entry.translation} word={entry.word} />
              <Pressable
                className="rounded-md p-2 active:bg-primary/10"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => {
                  // Guard against navigating to /edit-word/undefined (the route
                  // param then becomes the string "undefined" and the edit page
                  // throws "Dictionary entry not found"). Capture so we can trace
                  // where an entry without an id is coming from. See BAH-180.
                  if (!entry.id) {
                    Sentry.captureMessage("Edit nav with missing entry id", {
                      level: "warning",
                      extra: {
                        source: "DictionaryEntryCard",
                        word: entry.word,
                        translation: entry.translation,
                      },
                    });
                    return;
                  }
                  router.push(`/(search)/(home)/edit-word/${entry.id}`);
                }}
              >
                <Edit color={colors.mutedForeground} size={18} />
              </Pressable>
              {hasExpandableContent && (
                <Animated.View style={chevronStyle}>
                  <ChevronDown color={colors.mutedForeground} size={18} />
                </Animated.View>
              )}
            </View>
          </View>

          {isExpanded && hasExpandableContent && (
            <ExpandedDetails document={entry} id={entry.id} />
          )}
        </View>
      </Pressable>
    );
  }
);

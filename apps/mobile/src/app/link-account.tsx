import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useIsFocused } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { Info } from "lucide-react-native";
import { useEffect } from "react";
import { Controller, type SubmitHandler, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";
import { AppleLoginButton } from "@/components/AppleLoginButton";
import { GithubLoginButton } from "@/components/GithubLoginButton";
import { Page } from "@/components/Page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useThemeColors } from "@/lib/theme";
import { authClient } from "@/utils/auth-client";

const LinkAccountFormSchema = z.object({
  email: z.string().email().min(5).max(256),
});

export default function LinkAccountScreen() {
  const router = useRouter();
  const { primary } = useThemeColors();
  const { data: session } = authClient.useSession();
  const isFocused = useIsFocused();
  const isLinked = !!session?.user && !session.user.isAnonymous;

  // Apple and GitHub sign-in finish outside this screen's handlers, so close
  // it once the session shows the guest account has been linked. The email
  // flow closes itself from link-code, where this screen isn't focused.
  useEffect(() => {
    if (isFocused && isLinked && router.canGoBack()) {
      router.back();
    }
  }, [isFocused, isLinked, router]);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(LinkAccountFormSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit: SubmitHandler<
    z.infer<typeof LinkAccountFormSchema>
  > = async ({ email }) => {
    const lowerCaseEmail = email.toLowerCase();

    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email: lowerCaseEmail,
      type: "sign-in",
    });

    if (error) {
      console.error("There was an error sending the OTP: ", error);

      setError("root", {
        message: t`Please try again.`,
      });

      return;
    }

    router.push(`/link-code/${lowerCaseEmail}`);
  };

  return (
    <Page className="!bg-background">
      <View className="flex-row items-start gap-2.5 rounded-lg bg-primary/10 p-3">
        <Info color={primary} size={16} />
        <Text className="flex-1 text-foreground/70 text-xs">
          <Trans>Your existing words and progress will be kept.</Trans>
        </Text>
      </View>

      <Text className="text-center font-bold text-2xl text-foreground tracking-tight">
        <Trans>Create Your Account</Trans>
      </Text>

      <Text className="mt-[-12] text-center text-muted-foreground text-sm">
        <Trans>Sign up to save your dictionary and sync across devices</Trans>
      </Text>

      <View className="mb-6 w-full gap-y-2">
        <Text className="flex w-full flex-col gap-y-4 text-foreground">
          <Trans>Email</Trans>
        </Text>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              autoCapitalize="none"
              keyboardType="email-address"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
          rules={{
            required: true,
          }}
        />
        {errors.email && (
          <Text className="font-medium text-destructive">
            <Trans>This field is required.</Trans>
          </Text>
        )}

        <Text className="text-muted-foreground text-sm">
          <Trans>This is case insensitive.</Trans>
        </Text>
      </View>

      {!!errors.root?.message && (
        <Text className="font-medium text-destructive">
          {errors.root?.message}
        </Text>
      )}

      <Button disabled={isSubmitting} onPress={() => handleSubmit(onSubmit)()}>
        <Trans>Continue with Email</Trans>
      </Button>

      <View className="my-6 flex-row items-center">
        <View className="h-[1px] flex-1 bg-gray-300 dark:bg-gray-700" />
        <Text className="mx-4 text-gray-500 text-sm dark:text-gray-400">
          <Trans>Or</Trans>
        </Text>
        <View className="h-[1px] flex-1 bg-gray-300 dark:bg-gray-700" />
      </View>

      <View className="gap-y-3">
        <GithubLoginButton />
        <AppleLoginButton />
      </View>

      <Text
        className="mt-2 text-center font-medium text-muted-foreground text-sm"
        onPress={() => router.back()}
      >
        <Trans>Maybe Later</Trans>
      </Text>
    </Page>
  );
}

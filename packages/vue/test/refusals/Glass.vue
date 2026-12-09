<template>
  <Stack>
    <Glass
      variant="frosted"
      radius="round"
      tint="glow"
      backgroundColor="white"
      borderRadius="8"
    >
      <Text text="Glass" />
    </Glass>
    <GlassGroup spacing="400">
      <Glass fallback="none" interactive="yes">
        <Text text="Far" />
      </Glass>
    </GlassGroup>
    <Glass columns="1fr auto" rows="auto auto">
      <Text text="Both" />
    </Glass>
  </Stack>
</template>

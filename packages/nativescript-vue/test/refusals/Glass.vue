<template>
  <StackLayout>
    <GlassView
      glassStyle="frosted"
      glassRadius="round"
      glassTint="glow"
      backgroundColor="white"
      borderRadius="8"
    >
      <Label text="Glass" />
    </GlassView>
    <GlassContainer glassSpacing="400">
      <GlassView glassFallback="none" glassInteractive="yes">
        <Label text="Far" />
      </GlassView>
    </GlassContainer>
    <GlassView columns="*, auto" rows="auto, auto">
      <Label text="Both" />
    </GlassView>
  </StackLayout>
</template>

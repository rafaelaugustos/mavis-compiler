<template>
  <Stack>
    <Scroll>
      <Text text="No height" />
    </Scroll>
    <Scroll height="200" axis="diagonal">
      <Text text="One" />
      <Text text="Two" />
    </Scroll>
    <Stack axis="horizontal">
      <Scroll axis="horizontal">
        <Text text="No width" />
      </Scroll>
    </Stack>
    <Icon src="~/assets/logo.png" width="40" height="40" />
    <Icon name="star" />
    <Icon width="40" height="40" />
  </Stack>
</template>

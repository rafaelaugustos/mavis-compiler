<template>
  <Column>
    <slot name="header" />
    <slot />
    <slot name="footer">
      <Text text="Nothing more" />
    </slot>
  </Column>
</template>

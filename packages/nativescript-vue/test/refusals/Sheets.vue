<template>
  <StackLayout class="page">
    <Label text="Title" class="muted" />
  </StackLayout>
</template>

<style scoped>
.page {
  padding: 16;
  border-width: 1;
  color: #333 !important;
}
.page > Label,
Label:highlighted,
#title {
  color: red;
}
@media (min-width: 600) {
  .page {
    padding: 32;
  }
}
.muted {
  opacity: half;
  font-size: 1.5em;
  white-space: pre;
  margin: 1 2 3 4 5;
  .nested {
    color: blue;
  }
}
</style>

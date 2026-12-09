<template>
  <StackLayout>
    <ScrollView>
      <Label text="No height" />
    </ScrollView>
    <ScrollView height="200" orientation="diagonal">
      <Label text="One" />
      <Label text="Two" />
    </ScrollView>
    <StackLayout orientation="horizontal">
      <ScrollView orientation="horizontal">
        <Label text="No width" />
      </ScrollView>
    </StackLayout>
    <Image src="~/assets/logo.png" width="40" height="40" />
    <Image src="sys://star" />
    <Image width="40" height="40" />
  </StackLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'nativescript-vue'
import PlanRow from './PlanRow.vue'

const seats = ref(3)
const isYearly = ref(false)
const isConfirmed = ref(false)

const price = computed(() => (isYearly.value ? 96 : 10))
const total = computed(() => seats.value * price.value)

function remove() {
  if (seats.value > 1) seats.value--
}
</script>

<template>
  <StackLayout class="screen">
    <Label text="Team plan" class="title" />
    <Label
      text="Everything in Free, and shared projects for the whole team, with no limit on how many."
      textWrap="true"
      class="lead"
    />
    <StackLayout class="card">
      <PlanRow label="Seats" :value="`${seats}`" />
      <PlanRow label="Each" :value="`${price} a ${isYearly ? 'year' : 'month'}`" />
      <GridLayout columns="*, auto" class="setting">
        <Label col="0" text="Pay by the year" />
        <Switch col="1" v-model="isYearly" />
      </GridLayout>
    </StackLayout>
    <StackLayout orientation="horizontal" horizontalAlignment="center" class="stepper">
      <Button text="-" class="round" @tap="remove" />
      <Label :text="`${seats}`" class="count" />
      <Button text="+" class="round" @tap="seats++" />
    </StackLayout>
    <Label :text="`${total} in all`" class="total" />
    <Button text="Continue" class="primary" @tap="isConfirmed = true" />
    <Label v-if="isConfirmed" text="Thank you" horizontalAlignment="right" class="thanks" />
  </StackLayout>
</template>

<style scoped>
.screen {
  padding: 20;
  background-color: #f2f2f7;
}
.title {
  font-size: 30;
  font-weight: bold;
}
.lead {
  color: rgba(60, 60, 67, 0.6);
  margin: 4 0 20 0;
}
.card {
  background-color: white;
  border-radius: 14;
  padding: 4 16;
}
.setting {
  padding: 10 0;
}
.stepper {
  margin: 24 0 8 0;
}
.round {
  width: 44;
  height: 44;
  border-radius: 22;
  font-size: 22;
  color: #007aff;
  background-color: #e5f1ff;
}
.count {
  width: 64;
  font-size: 22;
  font-weight: 600;
  text-align: center;
}
.total {
  text-align: center;
  color: #3c3c43;
  margin-bottom: 20;
}
.primary {
  color: white;
  font-weight: 600;
  background-color: #007aff;
  border-radius: 12;
  padding: 14 0;
}
.thanks {
  margin-top: 12;
  opacity: 0.6;
}
</style>

package com.example.expenses.util

import kotlinx.collections.immutable.toPersistentList

/**
 * A list with one more element, which shares the elements of the one it grows from: an array
 * that is pushed to again and again costs what each push adds, not a copy of all of it.
 */
internal fun <T> List<T>.twAppend(value: T): List<T> = toPersistentList().add(value)

package com.margelo.nitro.herouitoast

import androidx.core.view.WindowInsetsAnimationCompat
import androidx.core.view.WindowInsetsCompat

/** Whether this animation moves the keyboard. */
internal val WindowInsetsAnimationCompat.isImeAnimation: Boolean
  get() = (typeMask and WindowInsetsCompat.Type.ime()) != 0

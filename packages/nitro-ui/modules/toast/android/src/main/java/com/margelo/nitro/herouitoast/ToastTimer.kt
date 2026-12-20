package com.margelo.nitro.herouitoast

import android.os.Handler
import android.os.Looper
import android.os.SystemClock

/**
 * A toast's auto-dismiss timer, like heroui-native's: it pauses while the toast is touched and
 * resumes with the time it had left. `milliseconds` below zero never fires.
 */
internal class ToastTimer(milliseconds: Double, private val onFire: () -> Unit) {
  private val handler = Handler(Looper.getMainLooper())
  private var remaining = if (milliseconds.isFinite() && milliseconds >= 0) milliseconds.toLong() else -1L
  private var startedAt = 0L
  private var isRunning = false
  private val fire = Runnable {
    isRunning = false
    onFire()
  }

  init {
    resume()
  }

  fun pause() {
    if (!isRunning) return
    handler.removeCallbacks(fire)
    isRunning = false
    remaining = (remaining - (SystemClock.uptimeMillis() - startedAt)).coerceAtLeast(0)
  }

  fun resume() {
    if (isRunning || remaining < 0) return
    startedAt = SystemClock.uptimeMillis()
    isRunning = true
    handler.postDelayed(fire, remaining)
  }

  fun cancel() {
    handler.removeCallbacks(fire)
    isRunning = false
    remaining = -1
  }
}

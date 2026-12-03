package com.margelo.nitro.herouisheet

import com.margelo.nitro.core.Promise

/** A promise that is already resolved, for calls with nothing to wait for. */
internal fun resolvedPromise(): Promise<Unit> = Promise<Unit>().also { it.resolve(Unit) }

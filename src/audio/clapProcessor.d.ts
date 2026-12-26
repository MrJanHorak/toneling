export class OnsetDetector {
  constructor(sampleRate: number)
  process(samples: Float32Array, firstFrame: number): number[]
}

import type { Levels } from './make'
import type { Skill } from './prompts'

export interface Lesson {
  id: string
  title: string
  skill: Skill
  levels: Partial<Levels>
  aim: string
  tip: string
  learn: string
}

/** Stable IDs are stored on the device. New lessons may be added without resetting progress. */
export const LESSONS: readonly Lesson[] = [
  { id: 'shape', title: 'Follow the shape', skill: 'sequence', levels: { sequenceTier: 0 }, aim: 'Hear whether a melody rises, falls, or stays put.', learn: 'Each arrow describes the move from one note to the next. Five notes have four moves.', tip: 'Listen for the direction between each pair of notes, not their names.' },
  { id: 'beat', title: 'Beats and eighths', skill: 'rhythm', levels: { rhythmLevel: 1, meter: 'simple' }, aim: 'Keep a steady beat and echo a simple rhythm.', learn: 'The beat is the steady pulse you can tap your foot to. Eighth notes divide one beat into two equal parts.', tip: 'Feel the beat first; fit the quicker sounds between beats.' },
  { id: 'anchor', title: 'Find the anchor', skill: 'sequence', levels: { sequenceTier: 1 }, aim: 'Recognize scale degrees 1, 3, and 5 against a tonic.', learn: 'The tonic is the note that feels like home. Scale degrees count notes upward from home: 1, 2, 3, and so on.', tip: 'Replay the tonic drone and compare each note with home.' },
  { id: 'home', title: 'Hear the key', skill: 'key', levels: { keyLevel: 1 }, aim: 'Find the tonal home in keys near C.', learn: 'A key names a home note and a major or minor sound. The wheel lets you play a candidate chord before guessing.', tip: 'Listen to the cadence and where the phrase comes to rest.' },
  { id: 'five', title: 'Five-note melodies', skill: 'sequence', levels: { sequenceTier: 2 }, aim: 'Follow melodies using the first five scale degrees.', learn: 'The melody uses notes 1 through 5 of its scale. Each number describes a note relative to home.', tip: 'Use the skeleton hint to pick out strong beats, then fill in the rest.' },
  { id: 'compound', title: 'A rolling beat', skill: 'rhythm', levels: { rhythmLevel: 1, meter: 'compound' }, aim: 'Feel the larger beats in 6/8 and tap the pattern back.', learn: 'In this 6/8 exercise, each bar has two main beats, each divided into three equal parts.', tip: 'Hear two rolling groups of three rather than six separate heavy beats.' },
  { id: 'sixteenths', title: 'Smaller subdivisions', skill: 'rhythm', levels: { rhythmLevel: 2, meter: 'simple' }, aim: 'Hear and reproduce sixteenth-note subdivisions.', learn: 'Four sixteenth notes fit evenly into one beat. The pulse stays steady while the notes move faster.', tip: 'Keep the main beat steady and use the rhythm syllables as a guide.' },
  { id: 'key_explorer', title: 'Explore more keys', skill: 'key', levels: { keyLevel: 2 }, aim: 'Use the circle of fifths to explore a wider set of keys.', learn: 'Neighboring positions on the wheel have closely related key signatures. A relative major and minor share a signature.', tip: 'Use the feedback after a guess to move toward the right signature.' },
  { id: 'full_scale', title: 'Full-scale melodies', skill: 'sequence', levels: { sequenceTier: 3 }, aim: 'Follow a longer melody across the scale.', learn: 'The melody can use the full scale, including the higher home note. The tonic drone keeps your reference nearby.', tip: 'Find the beginning and end first; listen again for the notes between.' },
  { id: 'syncopation', title: 'Off the beat', skill: 'rhythm', levels: { rhythmLevel: 3, meter: 'simple' }, aim: 'Keep your place through syncopated rhythms.', learn: 'Syncopation places emphasis away from the beats you might expect. The underlying pulse does not stop.', tip: 'Keep feeling the beat even when the pattern leaves a space.' },
  { id: 'drift', title: 'Find the drift', skill: 'tuner', levels: {}, aim: 'Hear when a melody sits sharp or flat and slide it back into tune.', learn: 'Tuning distance is measured in cents—one hundred cents make a single semitone. Even small mismatches create tension against the backing chord.', tip: 'Sweep past the center once to hear both sides, then settle where the roughness disappears.' },
  { id: 'odd_one', title: 'Spot the odd clip', skill: 'odd', levels: {}, aim: 'Compare five short clips and pick the one that breaks the pattern.', learn: 'Differences usually hide in one place: a changed note, a shifted rhythm, or a bent pitch. Holding the first clip in memory helps every comparison.', tip: 'Listen for the clip that interrupts your expectation rather than memorizing every note.' },
  { id: 'drums_first', title: 'Drums first', skill: 'unmask', levels: {}, aim: 'Identify the beat from the drums alone before the band joins in.', learn: 'Simple meters split each beat into two; compound meters roll in groups of three; triple meters group beats in threes with a clear downbeat.', tip: 'Tap along with the kick and snare to hear whether each bar feels like twos, threes, or rolling threes.' },
  { id: 'world_ear', title: 'Around the world', skill: 'atlas', levels: {}, aim: 'Use scale, meter, and instrument cues to place a folk tune on the map.', learn: 'Pentatonic scales, harmonic minor sevenths, drones, and asymmetric grooves like 7/8 carry strong clues about regional traditions.', tip: 'Listen past the melody alone—note the accompaniment texture and rhythm before pinning.' },
]

export const LESSON_GOAL = 2
export const LESSON_PASS = 700

export function recommendedLesson(progress: Readonly<Record<string, number>>): Lesson | undefined {
  return LESSONS.find((lesson) => (progress[lesson.id] ?? 0) < LESSON_GOAL)
}

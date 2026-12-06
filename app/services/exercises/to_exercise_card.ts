import type Exercise from '#models/exercise'
import ExerciseAttempt from '#models/exercise_attempt'

export async function solvedExerciseIds(userId?: number) {
  if (!userId) return new Set<number>()

  const solved = await ExerciseAttempt.query()
    .where('userId', userId)
    .where('correct', true)
    .distinct('exerciseId')

  return new Set(solved.map((a) => a.exerciseId))
}

export default function toExerciseCard(
  exercise: Exercise,
  { userId, solvedIds = new Set<number>() }: { userId?: number; solvedIds?: Set<number> }
) {
  return {
    id: exercise.id,
    title: exercise.title,
    statement: exercise.statement,
    difficulty: exercise.difficulty,
    difficultyLabel: exercise.difficultyLabel,
    kind: exercise.kind,
    kindLabel: exercise.kindLabel,
    datasetName: exercise.dataset.name,
    author: exercise.user.fullName ?? 'Comunidade',
    isOwner: exercise.userId === userId,
    solved: solvedIds.has(exercise.id),
  }
}

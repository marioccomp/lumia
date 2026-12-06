import edge from 'edge.js'

edge.global('isChristmasSeason', () => {
  const now = new Date()
  const month = now.getMonth()
  return month === 11 || (month === 0 && now.getDate() <= 6)
})

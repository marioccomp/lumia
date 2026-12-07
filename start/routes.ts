/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import env from '#start/env'
import { timingSafeEqual } from 'node:crypto'
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'
import { USERNAME_ROUTE_PATTERN } from '#services/users/reserved_usernames'
import { hintIpThrottle, hintUserThrottle, signupThrottle } from '#start/limiter'

router.get('/', [controllers.Home, 'show']).as('home')
router.get('/videos', [controllers.Videos, 'list']).as('videos.list')
router.get('/datasets', [controllers.Datasets, 'list']).as('datasets.list')
router.get('/busca', [controllers.Search, 'index']).as('search')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store']).use(signupThrottle)

    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

router
  .group(() => {
    router.post('logout', [controllers.Session, 'destroy'])
    router.post('/:id/subscribe', [controllers.UserSubscribes, 'subscribe'])
    router.delete('/:id/subscribe', [controllers.UserSubscribes, 'unsubscribe'])
    router.get('/videos/new', [controllers.Videos, 'create']).as('videos.create')
    router.get('/videos/new/:id', [controllers.Videos, 'created']).as('videos.created')
    router.post('/videos/new', [controllers.Videos, 'store']).as('videos.store')
    router.post('/videos/:id/comments', [controllers.Comments, 'create'])
    router.post('/videos/:id/comments/like', [controllers.Comments, 'toggleLike'])
    router.post('/videos/:id/like', [controllers.Likes, 'store'])
    router.post('/videos/:id/save', [controllers.Videos, 'save'])
    router.delete('/videos/:id/save', [controllers.Videos, 'unsave'])
    router.delete('/videos/:id/like', [controllers.Likes, 'delete'])
    router.put('/videos/:id/comments/:commentId', [controllers.Comments, 'update'])
    router.put('/videos/:id', [controllers.Videos, 'update']).as('videos.update')
    router.delete('/videos/:id/comments/:commentId', [controllers.Comments, 'delete'])
    router.delete('/videos/:id', [controllers.Videos, 'delete'])
    router.get('/my-channel', [controllers.Channel, 'me']).as('channels.me')
    router.get('/my-channel/edit', [controllers.Channel, 'edit']).as('channels.edit')
    router.put('/my-channel', [controllers.Channel, 'update']).as('channels.update')
    router.get('/datasets/new', [controllers.Datasets, 'create']).as('datasets.create')
    router.post('/datasets', [controllers.Datasets, 'store']).as('datasets.store')
    router.post('/dataset/:id/query', [controllers.Datasets, 'execute']).as('dataset.execute')

    router.get('/exercicios/novo', [controllers.Exercises, 'create']).as('exercises.create')
    router.post('/exercicios', [controllers.Exercises, 'store']).as('exercises.store')
    router
      .get('/exercicios/:id/editar', [controllers.Exercises, 'edit'])
      .as('exercises.edit')
      .where('id', router.matchers.number())
    router
      .put('/exercicios/:id', [controllers.Exercises, 'update'])
      .as('exercises.update')
      .where('id', router.matchers.number())
    router
      .delete('/exercicios/:id', [controllers.Exercises, 'destroy'])
      .as('exercises.destroy')
      .where('id', router.matchers.number())
    router
      .post('/exercicios/:id/tentativas', [controllers.Exercises, 'attempt'])
      .as('exercises.attempt')
      .where('id', router.matchers.number())
    router
      .post('/exercicios/:id/dica', [controllers.Exercises, 'hint'])
      .as('exercises.hint')
      .where('id', router.matchers.number())
      .use([hintIpThrottle, hintUserThrottle])
  })
  .use(middleware.auth())

router.get('/exercicios', [controllers.Exercises, 'index']).as('exercises.index')
router
  .get('/exercicios/:id', [controllers.Exercises, 'show'])
  .as('exercises.show')
  .where('id', router.matchers.number())

router.get('/health/live', [controllers.HealthChecks, 'live'])
router.get('datasets/:id', [controllers.Datasets, 'show']).as('dataset.show')

router
  .get('/health/ready', [controllers.HealthChecks, 'ready'])
  .use(({ request, response }, next) => {
    const secret = env.get('MONITORING_SECRET')
    const received = request.header('x-monitoring-secret') ?? ''
    if (
      secret &&
      received.length === secret.length &&
      timingSafeEqual(Buffer.from(received), Buffer.from(secret))
    ) {
      return next()
    }
    return response.unauthorized({ message: 'Unauthorized access' })
  })

router
  .post('/videos/:id/duration', [controllers.Videos, 'saveDuration'])
  .where('id', router.matchers.number())

router
  .get('/videos/:id', [controllers.Videos, 'show'])
  .as('videos.show')
  .where('id', router.matchers.number())

router
  .get('/:username', [controllers.Channel, 'show'])
  .as('channels.show')
  .where('username', {
    match: USERNAME_ROUTE_PATTERN,
    cast: (value) => value.toLowerCase(),
  })

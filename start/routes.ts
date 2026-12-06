/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'

router.get('/', [controllers.Home, 'show']).as('home')
router.get('/videos', [controllers.Videos, 'list']).as('videos.list')
router.get('/datasets', [controllers.Datasets, 'list']).as('datasets.list')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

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
  })
  .use(middleware.auth())

router.get('/health/live', [controllers.HealthChecks, 'live'])
router.get('datasets/:id', [controllers.Datasets, 'show']).as('dataset.show')

router
  .get('/health/ready', [controllers.HealthChecks, 'ready'])
  .use(({ request, response }, next) => {
    if (request.header('x-monitoring-secret') === 'some_secret_value') {
      return next()
    }
    return response.unauthorized({ message: 'Unauthorized access' })
  })

router
  .get('/videos/:id', [controllers.Videos, 'show'])
  .as('videos.show')
  .where('id', router.matchers.number())

router
  .get('/:username', [controllers.Channel, 'show'])
  .as('channels.show')
  .where('username', {
    match: /^@[a-zA-Z0-9_]+$/,
    cast: (value) => value.slice(1).toLowerCase(),
  })

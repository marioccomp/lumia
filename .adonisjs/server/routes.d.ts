import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'home': { paramsTuple?: []; params?: {} }
    'videos.list': { paramsTuple?: []; params?: {} }
    'datasets.list': { paramsTuple?: []; params?: {} }
    'search': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'new_account.store': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'user_subscribes.subscribe': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'user_subscribes.unsubscribe': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'videos.create': { paramsTuple?: []; params?: {} }
    'videos.created': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'videos.store': { paramsTuple?: []; params?: {} }
    'comments.create': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'comments.toggle_like': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'likes.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'videos.save': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'videos.unsave': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'likes.delete': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'comments.update': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'commentId': ParamValue} }
    'videos.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'comments.delete': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'commentId': ParamValue} }
    'videos.delete': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'channels.me': { paramsTuple?: []; params?: {} }
    'channels.edit': { paramsTuple?: []; params?: {} }
    'channels.update': { paramsTuple?: []; params?: {} }
    'datasets.create': { paramsTuple?: []; params?: {} }
    'datasets.store': { paramsTuple?: []; params?: {} }
    'dataset.execute': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.create': { paramsTuple?: []; params?: {} }
    'exercises.store': { paramsTuple?: []; params?: {} }
    'exercises.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.attempt': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.hint': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.index': { paramsTuple?: []; params?: {} }
    'exercises.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'health_checks.live': { paramsTuple?: []; params?: {} }
    'dataset.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'health_checks.ready': { paramsTuple?: []; params?: {} }
    'videos.save_duration': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'videos.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'channels.show': { paramsTuple: [ParamValue]; params: {'username': ParamValue} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'videos.list': { paramsTuple?: []; params?: {} }
    'datasets.list': { paramsTuple?: []; params?: {} }
    'search': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'videos.create': { paramsTuple?: []; params?: {} }
    'videos.created': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'channels.me': { paramsTuple?: []; params?: {} }
    'channels.edit': { paramsTuple?: []; params?: {} }
    'datasets.create': { paramsTuple?: []; params?: {} }
    'exercises.create': { paramsTuple?: []; params?: {} }
    'exercises.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.index': { paramsTuple?: []; params?: {} }
    'exercises.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'health_checks.live': { paramsTuple?: []; params?: {} }
    'dataset.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'health_checks.ready': { paramsTuple?: []; params?: {} }
    'videos.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'channels.show': { paramsTuple: [ParamValue]; params: {'username': ParamValue} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'videos.list': { paramsTuple?: []; params?: {} }
    'datasets.list': { paramsTuple?: []; params?: {} }
    'search': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'videos.create': { paramsTuple?: []; params?: {} }
    'videos.created': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'channels.me': { paramsTuple?: []; params?: {} }
    'channels.edit': { paramsTuple?: []; params?: {} }
    'datasets.create': { paramsTuple?: []; params?: {} }
    'exercises.create': { paramsTuple?: []; params?: {} }
    'exercises.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.index': { paramsTuple?: []; params?: {} }
    'exercises.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'health_checks.live': { paramsTuple?: []; params?: {} }
    'dataset.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'health_checks.ready': { paramsTuple?: []; params?: {} }
    'videos.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'channels.show': { paramsTuple: [ParamValue]; params: {'username': ParamValue} }
  }
  POST: {
    'new_account.store': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'user_subscribes.subscribe': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'videos.store': { paramsTuple?: []; params?: {} }
    'comments.create': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'comments.toggle_like': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'likes.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'videos.save': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'datasets.store': { paramsTuple?: []; params?: {} }
    'dataset.execute': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.store': { paramsTuple?: []; params?: {} }
    'exercises.attempt': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.hint': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'videos.save_duration': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'user_subscribes.unsubscribe': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'videos.unsave': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'likes.delete': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'comments.delete': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'commentId': ParamValue} }
    'videos.delete': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exercises.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PUT: {
    'comments.update': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'commentId': ParamValue} }
    'videos.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'channels.update': { paramsTuple?: []; params?: {} }
    'exercises.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}
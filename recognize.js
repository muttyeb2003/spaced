import '@tensorflow/tfjs-backend-cpu'
import '@tensorflow/tfjs-backend-webgl'
import * as tf from '@tensorflow/tfjs-core'
import {load} from '@tensorflow-models/coco-ssd'
let model
export async function recognize(canvas){
 await tf.ready()
 model??=await load({modelUrl:new URL('./model.json',import.meta.url).href})
 return model.detect(canvas,20,.38)
}

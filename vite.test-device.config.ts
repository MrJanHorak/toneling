import config from './vite.config'
import { mergeConfig } from 'vite'

export default mergeConfig(config, { cacheDir: 'node_modules/.vite-device-test' })

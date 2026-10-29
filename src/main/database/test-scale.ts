// // src/main/database/test-scale.ts

// import { SimulatorScaleService } from '../services/scale/simulator-scale.service'

// const scale = new SimulatorScaleService()

// console.log('🎮 Testing Scale Simulator')
// console.log('='.repeat(50))

// // Register listeners
// scale.onWeightChange((weight, stable) => {
//   console.log(`  ⚖️  Weight: ${weight.toFixed(3)} kg | Stable: ${stable}`)
// })

// scale.onStatusChange((connected, error) => {
//   console.log(`  📡 Connected: ${connected} | Error: ${error ?? 'None'}`)
// })

// // Test sequence
// const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// const runTest = async (): Promise<void> => {
//   console.log('\n1. Connecting...')
//   await scale.connect()

//   console.log('\n2. Setting weight to 1.5 kg...')
//   scale.setTargetWeight(1.5)

//   await sleep(2000)

//   console.log('\n3. Setting weight to 2.75 kg...')
//   scale.setTargetWeight(2.75)

//   await sleep(2000)

//   console.log('\n4. Setting instant weight to 0.5 kg...')
//   scale.setInstantWeight(0.5)

//   await sleep(1000)

//   console.log('\n5. Simulating unstable...')
//   scale.simulateUnstable()

//   await sleep(1000)

//   console.log('\n6. Setting weight to 3.2 kg...')
//   scale.setTargetWeight(3.2)

//   await sleep(2000)

//   console.log('\n7. Simulating error...')
//   scale.simulateError('Scale disconnected')

//   await sleep(1000)

//   console.log('\n8. Clearing error and reconnecting...')
//   scale.clearError()

//   await sleep(1000)

//   console.log('\n9. Disconnecting...')
//   await scale.disconnect()

//   console.log('\n' + '='.repeat(50))
//   console.log('✅ Scale simulator test completed!')
// }

// runTest().catch(console.error)

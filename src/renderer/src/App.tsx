import { Button } from "#components/ui/button"

function App() {
  window.api.categories.getAll().then((r) => console.log(r))
  return (
    <>
      <Button>hi</Button>
    </>
  )
}

export default App
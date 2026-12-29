import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import type { TipCreateDialogController } from '../hooks/useTipCreateDialog'
import { CreateTipFields } from './CreateTipFields'

interface CreateTipDialogProps {
    controller: TipCreateDialogController
}

export function CreateTipDialog({ controller }: CreateTipDialogProps) {
    const { showCreate, setShowCreate, isSaving, handleCreate } = controller

    return (
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>ثبت انعام جدید</DialogTitle>
                    <DialogDescription>
                        انعام دریافتی از مشتری را ثبت کنید؛ مبلغ انعام جدا از مبلغ فاکتور است.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4">
                    <CreateTipFields controller={controller} />
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowCreate(false)}
                            disabled={isSaving}
                        >
                            انصراف
                        </Button>
                        <Button type="submit" disabled={isSaving}>
                            {isSaving ? 'در حال ثبت...' : 'ثبت انعام'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

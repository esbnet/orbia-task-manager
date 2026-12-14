import { auth } from "@/auth";
import { idSchema } from "@/infra/validation/schemas";
import { TagModule } from "@/modules/tag";
import { z } from "zod";

const createTagSchema = z.object({
    name: z.string().min(1).max(50),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#3b82f6"),
});

const updateTagSchema = z
    .object({
        id: idSchema,
        name: z.string().trim().min(1).max(50).optional(),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    })
    .refine((data) => data.name !== undefined || data.color !== undefined, {
        message: "Informe name ou color",
    });

export async function GET() {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return Response.json({ error: "Não autorizado" }, { status: 401 });
        }

        const tags = await TagModule.list(session.user.id);
        return Response.json({ tags });
    } catch (error) {
        return Response.json({ error: "Failed to fetch tags" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return Response.json({ error: "Não autorizado" }, { status: 401 });
        }

        const body = await request.json();
        const { name, color } = createTagSchema.parse(body);

        const tag = await TagModule.create({ name, color, userId: session.user.id });
        return Response.json({ tag }, { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return Response.json({ error: error.issues }, { status: 400 });
        }
        return Response.json({ error: "Failed to create tag" }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return Response.json({ error: "Não autorizado" }, { status: 401 });
        }

        const body = await request.json();
        const { id, name, color } = updateTagSchema.parse(body);

        const tag = await TagModule.update(session.user.id, { id, name, color });
        if (!tag) {
            return Response.json({ error: "Tag não encontrada" }, { status: 404 });
        }
        return Response.json({ tag });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return Response.json({ error: error.issues }, { status: 400 });
        }
        return Response.json({ error: "Failed to update tag" }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return Response.json({ error: "Não autorizado" }, { status: 401 });
        }

        const id = idSchema.parse(new URL(request.url).searchParams.get("id"));

        const deleted = await TagModule.delete(session.user.id, id);
        if (!deleted) {
            return Response.json({ error: "Tag não encontrada" }, { status: 404 });
        }
        return new Response(null, { status: 204 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return Response.json({ error: error.issues }, { status: 400 });
        }
        return Response.json({ error: "Failed to delete tag" }, { status: 500 });
    }
}

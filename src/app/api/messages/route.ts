import { NextRequest, NextResponse } from "next/server";
import { auth } from "next-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const MessageSchema = z.object({
	content: z.string().min(1).max(1000),
	jobId: z.string(),
});

export async function POST(request: NextRequest) {
	const session = await auth();
	if (!session?.user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const body = await request.json();
	const parsed = MessageSchema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json({ error: "Invalid input" }, { status: 400 });
	}

	const { content, jobId } = parsed.data;

	// Check if user has access to this job
	const job = await prisma.jobRequest.findUnique({
		where: { id: jobId },
		include: { customer: true, quotes: { include: { tradesperson: true } } },
	});

	if (!job) {
		return NextResponse.json({ error: "Job not found" }, { status: 404 });
	}

	// Check if user is the customer or a tradesperson who quoted this job
	const isCustomer = job.customerId === (session.user as any).id;
	const isTradesperson = job.quotes.some(
		(quote) => quote.tradespersonId === (session.user as any).id
	);

	if (!isCustomer && !isTradesperson) {
		return NextResponse.json({ error: "Access denied" }, { status: 403 });
	}

	// Get or create conversation
	let conversation = await prisma.conversation.findUnique({
		where: { jobId },
	});

	if (!conversation) {
		conversation = await prisma.conversation.create({
			data: { jobId },
		});
	}

	// Create message
	const message = await prisma.message.create({
		data: {
			content,
			senderId: (session.user as any).id,
			conversationId: conversation.id,
		},
		include: {
			sender: { select: { id: true, name: true, email: true } },
		},
	});

	return NextResponse.json(message);
}

export async function GET(request: NextRequest) {
	const session = await auth();
	if (!session?.user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { searchParams } = new URL(request.url);
	const jobId = searchParams.get("jobId");

	if (!jobId) {
		return NextResponse.json({ error: "Job ID required" }, { status: 400 });
	}

	// Check if user has access to this job
	const job = await prisma.jobRequest.findUnique({
		where: { id: jobId },
		include: { customer: true, quotes: { include: { tradesperson: true } } },
	});

	if (!job) {
		return NextResponse.json({ error: "Job not found" }, { status: 404 });
	}

	// Check if user is the customer or a tradesperson who quoted this job
	const isCustomer = job.customerId === (session.user as any).id;
	const isTradesperson = job.quotes.some(
		(quote) => quote.tradespersonId === (session.user as any).id
	);

	if (!isCustomer && !isTradesperson) {
		return NextResponse.json({ error: "Access denied" }, { status: 403 });
	}

	// Get conversation and messages
	const conversation = await prisma.conversation.findUnique({
		where: { jobId },
		include: {
			messages: {
				include: {
					sender: { select: { id: true, name: true, email: true } },
				},
				orderBy: { createdAt: "asc" },
			},
		},
	});

	if (!conversation) {
		return NextResponse.json({ messages: [] });
	}

	return NextResponse.json({ messages: conversation.messages });
}

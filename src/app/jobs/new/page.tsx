import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { auth } from "next-auth";

const JobSchema = z.object({
	title: z.string().min(3),
	category: z.string().min(2),
	description: z.string().min(10),
	location: z.string().min(2),
	budget: z.coerce.number().positive(),
});

async function createJob(formData: FormData) {
	"use server";
	const session = await auth();
	if (!session?.user || (session.user as any).role !== "CUSTOMER") {
		throw new Error("Unauthorized");
	}
	const parsed = JobSchema.safeParse(Object.fromEntries(formData as any));
	if (!parsed.success) {
		return { error: "Invalid input" };
	}
	const { title, category, description, location, budget } = parsed.data as any;

	const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
	const cat = await prisma.category.upsert({
		where: { slug },
		update: { name: category },
		create: { name: category, slug },
	});

	await prisma.jobRequest.create({
		data: {
			title,
			description,
			location,
			budget,
			customerId: (session.user as any).id,
			categoryId: cat.id,
		},
	});
	redirect("/jobs");
}

export default function NewJobPage() {
	return (
		<div className="max-w-xl mx-auto py-10">
			<h1 className="text-2xl font-semibold mb-6">Post a Job</h1>
			<form action={createJob} className="space-y-4">
				<div>
					<label className="block mb-1">Title</label>
					<input name="title" className="w-full border p-2 rounded" required />
				</div>
				<div>
					<label className="block mb-1">Category</label>
					<input name="category" className="w-full border p-2 rounded" required />
				</div>
				<div>
					<label className="block mb-1">Description</label>
					<textarea name="description" className="w-full border p-2 rounded" rows={5} required />
				</div>
				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label className="block mb-1">Location</label>
						<input name="location" className="w-full border p-2 rounded" required />
					</div>
					<div>
						<label className="block mb-1">Budget (£)</label>
						<input name="budget" type="number" step="0.01" className="w-full border p-2 rounded" required />
					</div>
				</div>
				<button className="bg-black text-white px-4 py-2 rounded">Submit</button>
			</form>
		</div>
	);
}

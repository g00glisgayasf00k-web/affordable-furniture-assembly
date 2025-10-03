import { auth } from "next-auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

async function getUsers() {
	return prisma.user.findMany({
		include: {
			_count: {
				select: {
					jobRequests: true,
					quotes: true,
					paymentsMade: true,
					paymentsReceived: true,
				},
			},
		},
		orderBy: { createdAt: "desc" },
	});
}

export default async function AdminUsersPage() {
	const session = await auth();
	if (!session?.user || (session.user as any).role !== "ADMIN") {
		redirect("/signin");
	}

	const users = await getUsers();

	return (
		<div className="max-w-7xl mx-auto py-10">
			<div className="flex justify-between items-center mb-8">
				<h1 className="text-3xl font-semibold">User Management</h1>
				<Link href="/admin" className="bg-gray-600 text-white px-4 py-2 rounded">
					Back to Dashboard
				</Link>
			</div>

			<div className="bg-white border rounded-lg overflow-hidden">
				<table className="w-full">
					<thead className="bg-gray-50">
						<tr>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								User
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Role
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Jobs Posted
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Quotes Submitted
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Payments
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Joined
							</th>
						</tr>
					</thead>
					<tbody className="bg-white divide-y divide-gray-200">
						{users.map((user) => (
							<tr key={user.id}>
								<td className="px-6 py-4 whitespace-nowrap">
									<div>
										<div className="text-sm font-medium text-gray-900">
											{user.name || "No name"}
										</div>
										<div className="text-sm text-gray-500">{user.email}</div>
									</div>
								</td>
								<td className="px-6 py-4 whitespace-nowrap">
									<span
										className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
											user.role === "ADMIN"
												? "bg-red-100 text-red-800"
												: user.role === "TRADESPERSON"
												? "bg-blue-100 text-blue-800"
												: "bg-green-100 text-green-800"
										}`}
									>
										{user.role}
									</span>
								</td>
								<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
									{user._count.jobRequests}
								</td>
								<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
									{user._count.quotes}
								</td>
								<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
									{user._count.paymentsMade + user._count.paymentsReceived}
								</td>
								<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
									{new Date(user.createdAt).toLocaleDateString()}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			{users.length === 0 && (
				<div className="text-center py-8">
					<p className="text-gray-500">No users found.</p>
				</div>
			)}
		</div>
	);
}

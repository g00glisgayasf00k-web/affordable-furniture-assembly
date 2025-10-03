"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

interface Message {
	id: string;
	content: string;
	createdAt: string;
	sender: {
		id: string;
		name: string | null;
		email: string;
	};
}

export default function MessagesPage({ params }: { params: { id: string } }) {
	const { data: session, status } = useSession();
	const router = useRouter();
	const [messages, setMessages] = useState<Message[]>([]);
	const [newMessage, setNewMessage] = useState("");
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		if (status === "loading") return;
		if (!session) {
			router.push("/signin");
			return;
		}
		fetchMessages();
	}, [session, status]);

	const fetchMessages = async () => {
		try {
			const response = await fetch(`/api/messages?jobId=${params.id}`);
			if (response.ok) {
				const data = await response.json();
				setMessages(data.messages || []);
			}
		} catch (error) {
			console.error("Failed to fetch messages:", error);
		} finally {
			setLoading(false);
		}
	};

	const sendMessage = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!newMessage.trim()) return;

		try {
			const response = await fetch("/api/messages", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					content: newMessage,
					jobId: params.id,
				}),
			});

			if (response.ok) {
				const message = await response.json();
				setMessages([...messages, message]);
				setNewMessage("");
			}
		} catch (error) {
			console.error("Failed to send message:", error);
		}
	};

	if (loading) {
		return <div className="max-w-4xl mx-auto py-10">Loading...</div>;
	}

	return (
		<div className="max-w-4xl mx-auto py-10">
			<h1 className="text-2xl font-semibold mb-6">Messages</h1>

			{/* Messages */}
			<div className="border rounded-lg h-96 overflow-y-auto p-4 mb-4 bg-gray-50">
				{messages.length === 0 ? (
					<p className="text-gray-500 text-center">No messages yet. Start the conversation!</p>
				) : (
					messages.map((message) => (
						<div
							key={message.id}
							className={`mb-4 ${
								message.sender.id === (session?.user as any)?.id ? "text-right" : "text-left"
							}`}
						>
							<div
								className={`inline-block max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
									message.sender.id === (session?.user as any)?.id
										? "bg-blue-600 text-white"
										: "bg-white border"
								}`}
							>
								<p className="text-sm">{message.content}</p>
								<p className="text-xs opacity-75 mt-1">
									{message.sender.name || message.sender.email} •{" "}
									{new Date(message.createdAt).toLocaleString()}
								</p>
							</div>
						</div>
					))
				)}
			</div>

			{/* Message Form */}
			<form onSubmit={sendMessage} className="flex gap-2">
				<input
					type="text"
					value={newMessage}
					onChange={(e) => setNewMessage(e.target.value)}
					placeholder="Type your message..."
					className="flex-1 border p-2 rounded"
					required
				/>
				<button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">
					Send
				</button>
			</form>
		</div>
	);
}

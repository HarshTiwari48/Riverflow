import { answerCollection, db, questionCollection, voteCollection } from "@/models/name";
import { databases, users } from "@/models/server/config";
import { UserPrefs } from "@/store/Auth";
import { NextRequest, NextResponse } from "next/server";
import { Query, ID } from "node-appwrite";

////check from github firstttt


export async function POST(request: NextRequest){
    try {
        //grab data
        const {votedById, voteStatus, type, typeId} = await request.json()
        //list-document
        const response = await databases.listDocuments(db, voteCollection, [
            Query.equal("type", type),
            Query.equal("typeId", typeId),
            Query.equal("votedById", votedById),
        ])
        if (response.documents.length > 0 ) {
            await databases.deleteDocument(db, voteCollection, response.documents[0].$id)

            //decrease rep of question/answer
            const QuestionOrAnswer = await databases.getDocument(
                db,
                type === "question" ? questionCollection: answerCollection,
                typeId
            );

            const authorPrefs = await users.getPrefs<UserPrefs>(QuestionOrAnswer.authorId)

            await users.updatePrefs<UserPrefs>(QuestionOrAnswer.authorId, {
                reputation: response.documents[0].voteStatus ==="upvoted" ? Number(authorPrefs.reputation) - 1 : Number(authorPrefs.reputation) - 1
            })

        }
        // it means prev vote does not exists or vote status is changed
        if (response.documents[0]?.voteStatus !== voteStatus) {
            const doc = await databases.createDocument(db, voteCollection, ID.unique(), {
                type,
                typeId,
                voteStatus,
                votedById
            });
            //handle rap inc or dec
            const QuestionOrAnswer = await databases.getDocument(
                db,
                type === "question" ? questionCollection: answerCollection,
                typeId
            );

            const authorPrefs = await users.getPrefs<UserPrefs>(QuestionOrAnswer.authorId)
            //if vote was present
            if (response.documents[0]) {
                await users.updatePrefs<UserPrefs>(QuestionOrAnswer.authorId, {
                    // that means prev vote was "upvoted and new vote is "downvoted so we have to decrease rep
                    reputation: response.documents[0].voteStatus === "upvoted" ? Number(authorPrefs.reputation) - 1 :
                    Number(authorPrefs.reputation) + 1,
                });
            } else {
                await users.updatePrefs<UserPrefs>(QuestionOrAnswer.authorId, {
                    reputation: 
                    // that means prev vote was "upvoted " and new vote is downvoted so we dec the rep
                    voteStatus === "upvoted" ? Number(authorPrefs.reputation) + 1 : Number(authorPrefs.reputation) -1,
                });
            }

           
        }

        const [upvotes, downvotes] = await Promise.all([
            databases.listDocuments(db, voteCollection, [
                Query.equal("type", type),
                Query.equal("typeId", typeId),
                Query.equal("voteStatus", "upvoted"),
                Query.equal("votedById", votedById),
                Query.limit(1),
            ]),
            databases.listDocuments(db, voteCollection, [
                Query.equal("type", type),
                Query.equal("typeId", typeId),
                Query.equal("voteStatus", "downvoted"),
                Query.equal("votedById", votedById),
                Query.limit(1),
            ]),

        ])

        return NextResponse.json({
            data: {
                document: null, voteResult: upvotes.total = downvotes.total
            }
        }, {status: 200})


    } catch (error: any) {
        return NextResponse.json(
                    {
                        error: error?.message || "error in Voting"
                    },
                    {
                        status: error?.status || error?.code || 500
                    }
                )
    }
}
import { ActionLogs, DocumentInterface, EntityInfo, RequiredPermission, resolveEntityClass } from "@dextinity/cms-api";
import { Embedded, Entity, ManyToMany, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import { Collection, OptionalProps } from "@mikro-orm/postgresql";
import type { Type } from "@nestjs/common";
import { Field, ID, Int, ObjectType } from "@nestjs/graphql";
import { randomUUID } from "crypto";

import type { EmailCampaignInterface } from "../../email-campaign/entities/email-campaign-entity.factory.js";
import type { BrevoContactFilterAttributesInterface, EmailCampaignScopeInterface } from "../../types.js";

export interface TargetGroupInterface {
    [OptionalProps]?: "createdAt" | "updatedAt" | "totalSubscribers";
    id: string;
    createdAt: Date;
    updatedAt: Date;
    title: string;
    isMainList: boolean;
    brevoId: number;
    totalSubscribers: number;
    scope: EmailCampaignScopeInterface;
    filters?: BrevoContactFilterAttributesInterface;
    assignedContactsTargetGroupBrevoId?: number;
    campaigns: Collection<EmailCampaignInterface, object>;
    isTestList: boolean;
}

export function createTargetGroupEntity({
    Scope,
    BrevoFilterAttributes,
}: {
    Scope: Type<EmailCampaignScopeInterface>;
    BrevoFilterAttributes?: Type<BrevoContactFilterAttributesInterface>;
}): Type<TargetGroupInterface> {
    @Entity({ abstract: true })
    @ObjectType({
        implements: () => [DocumentInterface],
        isAbstract: true,
    })
    class TargetGroupBase implements TargetGroupInterface, DocumentInterface {
        [OptionalProps]?: "createdAt" | "updatedAt" | "totalSubscribers";

        @PrimaryKey({ columnType: "uuid" })
        @Field(() => ID)
        id: string = randomUUID();

        @Property({ columnType: "timestamp with time zone" })
        @Field()
        createdAt: Date = new Date();

        @Property({ columnType: "timestamp with time zone", onUpdate: () => new Date() })
        @Field()
        updatedAt: Date = new Date();

        @Property({ columnType: "text" })
        @Field()
        title: string;

        @Property({ columnType: "boolean" })
        @Field()
        isMainList: boolean;

        @Property({ columnType: "boolean" })
        @Field()
        isTestList: boolean;

        @Property({ columnType: "int" })
        @Field(() => Int)
        brevoId: number;

        @Field(() => Int)
        totalSubscribers: number;

        @Embedded(() => Scope)
        @Field(() => Scope)
        scope: typeof Scope;

        @Property({ columnType: "int", nullable: true })
        @Field(() => Int, { nullable: true })
        assignedContactsTargetGroupBrevoId?: number;

        @ManyToMany(
            () => resolveEntityClass<EmailCampaignInterface>("BrevoEmailCampaign"),
            (campaign: EmailCampaignInterface) => campaign.targetGroups,
        )
        campaigns = new Collection<EmailCampaignInterface>(this);
    }
    if (BrevoFilterAttributes) {
        @EntityInfo<TargetGroupInterface>({ name: "title" })
        @Entity()
        @RequiredPermission("brevoNewsletter")
        @ActionLogs()
        @ObjectType({
            implements: () => [DocumentInterface],
        })
        class BrevoTargetGroup extends TargetGroupBase {
            @Embedded(() => BrevoFilterAttributes, { nullable: true })
            @Field(() => BrevoFilterAttributes, { nullable: true })
            filters?: BrevoContactFilterAttributesInterface;
        }

        return BrevoTargetGroup;
    }

    @EntityInfo<TargetGroupInterface>({ name: "title" })
    @Entity()
    @RequiredPermission("brevoNewsletter")
    @ActionLogs()
    @ObjectType({
        implements: () => [DocumentInterface],
    })
    class BrevoTargetGroup extends TargetGroupBase {}

    return BrevoTargetGroup;
}

import { UpdatePostDto } from './dto/update-post.dto';
import { Injectable, NotFoundException, BadRequestException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePostDto } from './dto/create-post.dto';
import { QueryPostsDto } from './dto/query-posts.dto';
import { AdminRole, PostStatus, PostType, Prisma } from '@prisma/client';
import { extractYouTubeVideoId } from './youtube-url.validator';

const CONTENT_FIELDS = ['type', 'title', 'summary', 'content', 'thumbnail', 'videoUrl', 'tags', 'isHighlighted'] as const;

@Injectable()
export class ContentService {
  constructor(private prisma: PrismaService) {}

  /** Lấy danh sách bài viết công khai (chỉ PUBLISHED) */
  async findPublished(query: QueryPostsDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PostWhereInput = { status: PostStatus.PUBLISHED };

    if (query.type) {
      where.type = query.type;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search } },
        { summary: { contains: query.search } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isHighlighted: 'desc' }, { publishedAt: 'desc' }],
        select: {
          id: true,
          type: true,
          title: true,
          summary: true,
          thumbnail: true,
          tags: true,
          isHighlighted: true,
          publishedAt: true,
        },
      }),
      this.prisma.post.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /** Lấy chi tiết bài viết công khai */
  async findPublishedOne(id: string) {
    const post = await this.prisma.post.findFirst({
      where: { id, status: PostStatus.PUBLISHED },
      select: { id: true, type: true, title: true, summary: true, content: true, thumbnail: true, videoUrl: true, tags: true, isHighlighted: true, publishedAt: true, updatedAt: true },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết hoặc bài viết chưa được công khai');
    }
    return post;
  }

  /** Admin: Danh sách bài viết đầy đủ trạng thái */
  async findAllAdmin(query: QueryPostsDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PostWhereInput = { status: { not: PostStatus.ARCHIVED } };
    if (query.status) {
      where.OR = [{ status: query.status }, { status: PostStatus.PUBLISHED, revisionStatus: query.status }];
      delete where.status;
    }
    if (query.type) where.type = query.type;
    if (query.search) {
      where.AND = [{ OR: [
        { title: { contains: query.search } },
        { summary: { contains: query.search } },
      ] }];
    }

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, fullName: true, username: true } },
          reviewer: { select: { id: true, fullName: true, username: true } },
        },
      }),
      this.prisma.post.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }


  private async change(
    id: string,
    actorId: string,
    action: string | ((post: any) => string),
    version: number | undefined,
    build: (post: any) => Prisma.PostUncheckedUpdateManyInput,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const post = await tx.post.findUnique({ where: { id } });
      if (!post) throw new NotFoundException('Không tìm thấy bài viết');
      if (version !== undefined && version !== post.version) throw new ConflictException('Bài đã thay đổi. Tải lại danh sách trước khi thao tác.');
      const data = build(post);
      const resolvedAction = typeof action === 'function' ? action(post) : action;
      const changed = await tx.post.updateMany({ where: { id, version: post.version }, data: { ...data, version: { increment: 1 } } });
      if (!changed.count) throw new ConflictException('Bài vừa được người khác cập nhật. Vui lòng tải lại.');
      await tx.auditLog.create({ data: { adminId: actorId, action: resolvedAction, resource: 'post:' + id,
        detail: { fromStatus: post.status, version: post.version + 1 } } });
      return tx.post.findUnique({ where: { id } });
    });
  }

  private assertAuthor(post: any, actorId: string, role?: AdminRole) {
    const owner = post.revision ? post.revisionAuthorId : post.authorId;
    if (role !== AdminRole.SUPER_ADMIN && owner !== actorId) throw new ForbiddenException('Chỉ người soạn hoặc quản trị viên được sửa/gửi duyệt bài này');
  }

  private assertDirectPublishAllowed(actorId: string, role?: AdminRole) {
    if (role !== AdminRole.SUPER_ADMIN) {
      throw new ForbiddenException('Chỉ quản trị viên mới có quyền đăng bài trực tiếp');
    }
    const rawAllowlist = process.env.DIRECT_PUBLISH_ADMIN_IDS;
    if (rawAllowlist && rawAllowlist.trim()) {
      const allowedIds = rawAllowlist.split(',').map(s => s.trim()).filter(Boolean);
      if (allowedIds.length > 0 && !allowedIds.includes(actorId)) {
        throw new ForbiddenException('Tài khoản này chưa nằm trong danh sách được phép đăng bài trực tiếp');
      }
    }
  }

  private pickContentPatch(raw: Record<string, any>) {
    const patch: Record<string, any> = {};
    for (const key of CONTENT_FIELDS) {
      if (raw[key] !== undefined) {
        patch[key] = raw[key];
      }
    }
    return patch;
  }

  private normalizeVideoUrl(type: PostType, rawVideoUrl: unknown): string | null {
    if (type !== PostType.VIDEO) return null;
    if (rawVideoUrl === undefined || rawVideoUrl === null) return null;
    const trimmed = String(rawVideoUrl).trim();
    if (!trimmed) return null;
    const videoId = extractYouTubeVideoId(trimmed);
    if (!videoId) {
      throw new BadRequestException('Liên kết video phải là đường dẫn YouTube HTTPS hợp lệ');
    }
    return `https://youtu.be/${videoId}`;
  }

  async createDraft(dto: CreatePostDto, authorId: string) {
    const patch = this.pickContentPatch(dto as any);
    const videoUrl = this.normalizeVideoUrl(dto.type, patch.videoUrl);
    return this.prisma.$transaction(async tx => {
      const post = await tx.post.create({
        data: {
          type: dto.type,
          title: dto.title,
          summary: patch.summary ?? null,
          content: dto.content,
          thumbnail: patch.thumbnail || null,
          videoUrl,
          tags: dto.tags ?? [],
          isHighlighted: dto.isHighlighted ?? false,
          status: PostStatus.DRAFT,
          authorId,
        },
      });
      await tx.auditLog.create({ data: { adminId: authorId, action: 'POST_CREATE', resource: 'post:' + post.id } });
      return post;
    });
  }

  async publishNowNew(dto: CreatePostDto, actorId: string, role?: AdminRole) {
    this.assertDirectPublishAllowed(actorId, role);
    const patch = this.pickContentPatch(dto as any);
    const videoUrl = this.normalizeVideoUrl(dto.type, patch.videoUrl);
    return this.prisma.$transaction(async tx => {
      const post = await tx.post.create({
        data: {
          type: dto.type,
          title: dto.title,
          summary: patch.summary ?? null,
          content: dto.content,
          thumbnail: patch.thumbnail || null,
          videoUrl,
          tags: dto.tags ?? [],
          isHighlighted: dto.isHighlighted ?? false,
          status: PostStatus.PUBLISHED,
          authorId: actorId,
          reviewerId: null,
          rejectionNote: null,
          publishedAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          adminId: actorId,
          action: 'POST_PUBLISH_DIRECT',
          resource: 'post:' + post.id,
          detail: { fromStatus: null, version: 0 },
        },
      });
      return post;
    });
  }

  async publishNowExisting(id: string, dto: UpdatePostDto, actorId: string, role?: AdminRole) {
    this.assertDirectPublishAllowed(actorId, role);
    const { version, ...rest } = dto as any;
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
      throw new BadRequestException('Thiếu phiên bản bài viết hợp lệ (version)');
    }
    const patch = this.pickContentPatch(rest);
    for (const key of ['type', 'title', 'content', 'tags', 'isHighlighted']) {
      if (patch[key] === null) throw new BadRequestException('Trường ' + key + ' không được null');
    }

    return this.change(
      id,
      actorId,
      post => (post.status === PostStatus.PUBLISHED ? 'POST_UPDATE_LIVE' : 'POST_PUBLISH_DIRECT'),
      version,
      post => {
        if (post.status === PostStatus.ARCHIVED) {
          throw new BadRequestException('Không thể đăng trực tiếp bài viết đã lưu trữ');
        }
        const base = Object.fromEntries(CONTENT_FIELDS.map(k => [k, post[k]]));
        const rev = post.revision && typeof post.revision === 'object'
          ? this.pickContentPatch(post.revision as Record<string, any>)
          : {};
        const merged = { ...base, ...rev, ...patch };

        const title = typeof merged.title === 'string' ? merged.title.trim() : '';
        const content = typeof merged.content === 'string' ? merged.content.trim() : '';
        if (!title) throw new BadRequestException('Tiêu đề không được để trống');
        if (!content) throw new BadRequestException('Nội dung không được để trống');

        const type = merged.type as PostType;
        const videoUrl = this.normalizeVideoUrl(type, merged.videoUrl);

        return {
          type,
          title,
          summary: merged.summary ?? null,
          content,
          thumbnail: merged.thumbnail || null,
          videoUrl,
          tags: Array.isArray(merged.tags) ? merged.tags : [],
          isHighlighted: Boolean(merged.isHighlighted),
          status: PostStatus.PUBLISHED,
          reviewerId: null,
          publishedAt: post.publishedAt || new Date(),
          rejectionNote: null,
          revision: Prisma.DbNull,
          revisionStatus: null,
          revisionAuthorId: null,
        };
      },
    );
  }

  async returnPendingToDraft(id: string, actorId: string, role?: AdminRole, version?: number) {
    this.assertDirectPublishAllowed(actorId, role);
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
      throw new BadRequestException('Thiếu phiên bản bài viết hợp lệ (version)');
    }
    return this.change(id, actorId, 'POST_EDIT', version, post => {
      if (post.status === PostStatus.ARCHIVED) {
        throw new BadRequestException('Không thể thao tác với bài viết đã lưu trữ');
      }
      if (post.status === PostStatus.PUBLISHED && post.revision && post.revisionStatus === PostStatus.PENDING) {
        return { revisionStatus: PostStatus.DRAFT, rejectionNote: null };
      }
      if (post.status === PostStatus.PENDING) {
        return { status: PostStatus.DRAFT, rejectionNote: null, reviewerId: null };
      }
      throw new BadRequestException('Chỉ bài viết hoặc bản sửa đang chờ duyệt mới có thể đưa về nháp');
    });
  }

  async updatePost(id: string, dto: UpdatePostDto, actorId: string, role: AdminRole) {
    const { version, ...patch } = dto;
    for (const key of ['type', 'title', 'content', 'tags', 'isHighlighted']) {
      if ((patch as any)[key] === null) throw new BadRequestException('Trường ' + key + ' không được null');
    }
    if (!Object.keys(patch).length) throw new BadRequestException('Chưa có nội dung thay đổi');
    return this.change(id, actorId, 'POST_EDIT', version, post => {
      this.assertAuthor(post, actorId, role);
      if (post.status === PostStatus.ARCHIVED || post.status === PostStatus.PENDING || post.revisionStatus === PostStatus.PENDING)
        throw new BadRequestException('Không sửa bài lưu trữ hoặc đang chờ duyệt');
      if (post.status === PostStatus.PUBLISHED) {
        const current = post.revision || Object.fromEntries(['type','title','summary','content','thumbnail','videoUrl','tags','isHighlighted'].map(k => [k, post[k]]));
        return { revision: { ...current, ...patch }, revisionStatus: PostStatus.DRAFT, revisionAuthorId: actorId, rejectionNote: null };
      }
      return { ...patch, status: PostStatus.DRAFT, rejectionNote: null };
    });
  }

  async submitForReview(id: string, actorId: string, role?: AdminRole, version?: number) {
    return this.change(id, actorId, 'POST_SUBMIT', version, post => {
      this.assertAuthor(post, actorId, role);
      const state = post.revision ? post.revisionStatus : post.status;
      if (![PostStatus.DRAFT, PostStatus.REJECTED].includes(state)) throw new BadRequestException('Chỉ bản nháp hoặc bản bị từ chối mới được gửi duyệt');
      return post.revision
        ? { revisionStatus: PostStatus.PENDING, rejectionNote: null }
        : { status: PostStatus.PENDING, rejectionNote: null, reviewerId: null };
    });
  }

  async publishPost(id: string, reviewerId: string, version?: number) {
    return this.change(id, reviewerId, 'POST_PUBLISH', version, post => {
      const state = post.revision ? post.revisionStatus : post.status;
      if (state !== PostStatus.PENDING) throw new BadRequestException('Chỉ nội dung chờ duyệt mới được công khai');
      return { ...(post.revision || {}), status: PostStatus.PUBLISHED, reviewerId,
        publishedAt: post.publishedAt || new Date(), rejectionNote: null,
        revision: Prisma.DbNull, revisionStatus: null, revisionAuthorId: null };
    });
  }

  async rejectPost(id: string, reviewerId: string, note?: string, version?: number) {
    return this.change(id, reviewerId, 'POST_REJECT', version, post => {
      const state = post.revision ? post.revisionStatus : post.status;
      if (state !== PostStatus.PENDING) throw new BadRequestException('Chỉ nội dung chờ duyệt mới được từ chối');
      return post.revision ? { revisionStatus: PostStatus.REJECTED, rejectionNote: note || null }
        : { status: PostStatus.REJECTED, reviewerId, rejectionNote: note || null };
    });
  }

  async archivePost(id: string, adminId: string) {
    const current = await this.prisma.post.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Không tìm thấy bài viết');
    if (current.status === PostStatus.ARCHIVED) return { id, status: current.status };
    return this.change(id, adminId, 'POST_ARCHIVE', current.version, () => ({
      status: PostStatus.ARCHIVED, isHighlighted: false,
      revisionStatus: null, revision: Prisma.DbNull, revisionAuthorId: null,
    }));
  }
}

import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Observable, tap, catchError, throwError } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const gqlCtx = GqlExecutionContext.create(context);
    const info = gqlCtx.getInfo<{ fieldName: string; parentType: { name: string } }>();
    const req = gqlCtx.getContext<{ req: { user?: { id: string } } }>().req;

    const operation = `${info.parentType.name}.${info.fieldName}`;
    const userId = req.user?.id ?? 'anonymous';
    const startedAt = Date.now();

    this.logger.log(`→ ${operation} [user: ${userId}]`);

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startedAt;
        this.logger.log(`← ${operation} [${duration}ms]`);
      }),
      catchError((error: Error) => {
        const duration = Date.now() - startedAt;
        this.logger.error(
          `✗ ${operation} [${duration}ms] — ${error.message}`,
          error.stack,
        );
        return throwError(() => error);
      }),
    );
  }
}

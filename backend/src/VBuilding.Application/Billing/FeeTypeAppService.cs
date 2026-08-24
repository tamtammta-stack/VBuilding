using Microsoft.AspNetCore.Authorization;
using VBuilding.Billing.Dtos;
using VBuilding.Permissions;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Billing;

/// <summary>Catalogue of billable services used when invoices are generated.</summary>
[Authorize(VBuildingPermissions.FeeTypes.Default)]
public class FeeTypeAppService : VBuildingAppService
{
    private readonly IRepository<FeeType, Guid> _feeTypeRepository;
    private readonly IRepository<InvoiceItem, Guid> _invoiceItemRepository;
    private readonly IRepository<Invoice, Guid> _invoiceRepository;

    public FeeTypeAppService(
        IRepository<FeeType, Guid> feeTypeRepository,
        IRepository<InvoiceItem, Guid> invoiceItemRepository,
        IRepository<Invoice, Guid> invoiceRepository)
    {
        _feeTypeRepository = feeTypeRepository;
        _invoiceItemRepository = invoiceItemRepository;
        _invoiceRepository = invoiceRepository;
    }

    public async Task<ListResultDto<FeeTypeDto>> GetListAsync(bool onlyActive = false)
    {
        var feeTypes = await _feeTypeRepository.GetQueryableAsync();
        var items = await _invoiceItemRepository.GetQueryableAsync();

        if (onlyActive) feeTypes = feeTypes.Where(f => f.IsActive);

        var query = from feeType in feeTypes
                    orderby feeType.Code
                    select new FeeTypeDto
                    {
                        Id = feeType.Id,
                        Code = feeType.Code,
                        Name = feeType.Name,
                        Calculation = feeType.Calculation,
                        UnitPrice = feeType.UnitPrice,
                        Unit = feeType.Unit,
                        IsActive = feeType.IsActive,
                        Note = feeType.Note,
                        UsageCount = items.Count(i => i.FeeTypeId == feeType.Id)
                    };

        return new ListResultDto<FeeTypeDto>(await AsyncExecuter.ToListAsync(query));
    }

    [Authorize(VBuildingPermissions.FeeTypes.Create)]
    public async Task<FeeTypeDto> CreateAsync(CreateUpdateFeeTypeDto input)
    {
        var code = input.Code.Trim().ToUpperInvariant();
        if (await _feeTypeRepository.AnyAsync(f => f.Code == code))
            throw new BusinessException(VBuildingDomainErrorCodes.FeeTypeCodeAlreadyExists).WithData("0", code);

        var feeType = new FeeType(GuidGenerator.Create(), CurrentTenant.Id, code, input.Name,
            input.Calculation, input.UnitPrice)
        {
            Unit = input.Unit,
            IsActive = input.IsActive,
            Note = input.Note
        };

        await _feeTypeRepository.InsertAsync(feeType, autoSave: true);
        return ObjectMapper.Map<FeeType, FeeTypeDto>(feeType);
    }

    [Authorize(VBuildingPermissions.FeeTypes.Edit)]
    public async Task<FeeTypeDto> UpdateAsync(Guid id, CreateUpdateFeeTypeDto input)
    {
        var feeType = await _feeTypeRepository.GetAsync(id);
        var code = input.Code.Trim().ToUpperInvariant();

        if (code != feeType.Code && await _feeTypeRepository.AnyAsync(f => f.Code == code))
            throw new BusinessException(VBuildingDomainErrorCodes.FeeTypeCodeAlreadyExists).WithData("0", code);

        feeType.SetCode(code).SetName(input.Name);
        feeType.Calculation = input.Calculation;
        feeType.UnitPrice = input.UnitPrice;
        feeType.Unit = input.Unit;
        feeType.IsActive = input.IsActive;
        feeType.Note = input.Note;

        await _feeTypeRepository.UpdateAsync(feeType, autoSave: true);
        return ObjectMapper.Map<FeeType, FeeTypeDto>(feeType);
    }

    [Authorize(VBuildingPermissions.FeeTypes.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        // Live invoices keep pointing at the fee type, so deleting a used one would break
        // history. Lines of deleted invoices are ignored: they are no longer visible anywhere.
        var invoices = await _invoiceRepository.GetQueryableAsync();
        var items = await _invoiceItemRepository.GetQueryableAsync();

        var stillUsed = await AsyncExecuter.AnyAsync(
            items.Where(i => i.FeeTypeId == id).Where(i => invoices.Any(v => v.Id == i.InvoiceId)));

        if (stillUsed) throw new BusinessException(VBuildingDomainErrorCodes.FeeTypeInUse);

        await _feeTypeRepository.DeleteAsync(id);
    }
}

using AutoMapper;
using VBuilding.Billing;
using VBuilding.Billing.Dtos;
using VBuilding.Buildings;
using VBuilding.Buildings.Dtos;
using VBuilding.Cases.Dtos;
using VBuilding.Pets;
using VBuilding.Residents;
using VBuilding.Residents.Dtos;
using VBuilding.Vehicles;
using VBuilding.Vehicles.Dtos;

namespace VBuilding;

public class VBuildingApplicationAutoMapperProfile : Profile
{
    public VBuildingApplicationAutoMapperProfile()
    {
        CreateMap<Project, ProjectDto>()
            .ForMember(d => d.BuildingCount, o => o.Ignore())
            .ForMember(d => d.ApartmentCount, o => o.Ignore());

        CreateMap<Building, BuildingDto>()
            .ForMember(d => d.ProjectName, o => o.Ignore())
            .ForMember(d => d.ApartmentCount, o => o.Ignore());

        CreateMap<IssuedCards, IssuedCardsDto>();
        CreateMap<Apartment, ApartmentDto>()
            .ForMember(d => d.BuildingName, o => o.Ignore())
            .ForMember(d => d.FloorName, o => o.Ignore())
            .ForMember(d => d.Level, o => o.Ignore())
            .ForMember(d => d.ResidentCount, o => o.Ignore())
            .ForMember(d => d.VehicleCount, o => o.Ignore())
            .ForMember(d => d.PrimaryContactName, o => o.Ignore())
            .ForMember(d => d.PrimaryContactPhone, o => o.Ignore());

        CreateMap<ApartmentDto, ApartmentDetailDto>()
            .ForMember(d => d.Residents, o => o.Ignore())
            .ForMember(d => d.Vehicles, o => o.Ignore())
            .ForMember(d => d.Pets, o => o.Ignore());

        CreateMap<Resident, ResidentDto>()
            .ForMember(d => d.ApartmentCode, o => o.Ignore())
            .ForMember(d => d.BuildingId, o => o.Ignore())
            .ForMember(d => d.BuildingName, o => o.Ignore())
            .ForMember(d => d.UserName, o => o.Ignore());

        CreateMap<Vehicle, VehicleDto>()
            .ForMember(d => d.ApartmentCode, o => o.Ignore())
            .ForMember(d => d.ResidentName, o => o.Ignore());

        CreateMap<Pet, PetDto>();

        CreateMap<FeeType, FeeTypeDto>()
            .ForMember(d => d.UsageCount, o => o.Ignore());

        // The list query already produces the flat DTO; the detail type only adds collections.
        CreateMap<InvoiceDto, InvoiceDetailDto>()
            .ForMember(d => d.Items, o => o.Ignore())
            .ForMember(d => d.Payments, o => o.Ignore());

        // Same idea for cases: the projection produces the flat row, the detail type adds the
        // scalars and the four child collections that the app service fills in afterwards.
        CreateMap<CaseListDto, CaseDetailDto>()
            .ForMember(d => d.Cause, o => o.Ignore())
            .ForMember(d => d.HandlingMethod, o => o.Ignore())
            .ForMember(d => d.FinalResult, o => o.Ignore())
            .ForMember(d => d.EmergencyNote, o => o.Ignore())
            .ForMember(d => d.Notes, o => o.Ignore())
            .ForMember(d => d.Attachments, o => o.Ignore())
            .ForMember(d => d.EtaChanges, o => o.Ignore())
            .ForMember(d => d.Timeline, o => o.Ignore());
    }
}
